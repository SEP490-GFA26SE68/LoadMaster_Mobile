import { fail, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpCompanyDriverPayrollApi } from './company-driver-payroll-http'

const BASE = '/api/company/payroll'
const PERIOD = `${BASE}/periods/2026-11`

const PERIOD_DTO = {
  period: '2026-11',
  status: 'DRAFT',
  drivers: [
    {
      driverId: 7,
      driverName: 'Phạm Quốc Dũng',
      baseSalaryVnd: '8000000.00',
      totalKg: '4070.50',
      kgAmountVnd: 2442300,
      handlingAmountVnd: '120000',
      kpiAchieved: true,
      kpiAmountVnd: 500000,
      penaltyVnd: 200000,
      penaltyNote: 'Giao trễ',
      totalSalaryVnd: '10862300',
    },
    { driverId: 8, driverName: null, baseSalaryVnd: 8000000, totalKg: 0, kgAmountVnd: 0, totalSalaryVnd: 8000000 },
  ],
}

const PERIOD_MODEL = {
  period: '2026-11',
  status: 'DRAFT',
  drivers: [
    {
      driverId: '7',
      driverName: 'Phạm Quốc Dũng',
      baseSalaryVnd: 8_000_000,
      totalKg: 4_070.5,
      kgAmountVnd: 2_442_300,
      handlingAmountVnd: 120_000,
      kpiAchieved: true,
      kpiAmountVnd: 500_000,
      penaltyVnd: 200_000,
      penaltyNote: 'Giao trễ',
      totalSalaryVnd: 10_862_300,
    },
    {
      driverId: '8',
      driverName: '',
      baseSalaryVnd: 8_000_000,
      totalKg: 0,
      kgAmountVnd: 0,
      handlingAmountVnd: 0,
      kpiAchieved: false,
      kpiAmountVnd: 0,
      penaltyVnd: 0,
      penaltyNote: null,
      totalSalaryVnd: 8_000_000,
    },
  ],
}

const RATE_INPUT = {
  period: '2026-12',
  baseSalaryVnd: 8_200_000,
  rateVndPerKg: 4_000,
  commissionPercent: 15,
  handlingFeeVndPerKg: 100,
  handlingDriverPercent: 60,
  kpiTargetKg: null,
  kpiBonusVnd: null,
} as const

function payroll(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpCompanyDriverPayrollApi({ client: () => client }) }
}

describe('mức lương tài xế của công ty', () => {
  test('danh sách phiên bản: đủ cước, phần trăm và bốc dỡ; không có chỉ tiêu thì không dùng KPI; mới nhất đứng đầu', async () => {
    const { api } = payroll({
      [`GET ${BASE}/settings`]: () =>
        ok([
          { id: 1, effectiveFrom: '2026-05-01', baseSalaryVnd: 8000000, rateVndPerKg: 4000, commissionPercent: 15, kpiBonusVnd: 0, periodStatus: 'LOCKED' },
          {
            id: 2,
            effectiveFrom: '2026-11-01',
            baseSalaryVnd: '8200000.00',
            rateVndPerKg: '4100.50',
            commissionPercent: '12.5',
            handlingFeeVndPerKg: 100,
            handlingDriverPercent: 60,
            kpiTargetKg: '20000',
            kpiBonusVnd: 500000,
          },
        ]),
    })
    expect(await api.listRates()).toEqual([
      {
        id: '2',
        period: '2026-11',
        baseSalaryVnd: 8_200_000,
        rateVndPerKg: 4_100.5,
        commissionPercent: 12.5,
        handlingFeeVndPerKg: 100,
        handlingDriverPercent: 60,
        kpiTargetKg: 20_000,
        kpiBonusVnd: 500_000,
        periodStatus: null,
      },
      {
        id: '1',
        period: '2026-05',
        baseSalaryVnd: 8_000_000,
        rateVndPerKg: 4_000,
        commissionPercent: 15,
        handlingFeeVndPerKg: 0,
        handlingDriverPercent: 0,
        kpiTargetKg: null,
        kpiBonusVnd: null,
        periodStatus: 'LOCKED',
      },
    ])
  })

  test('lưu phiên bản: gửi ngày đầu tháng áp dụng và đủ các trường, KPI để trống gửi null', async () => {
    const { api, calls } = payroll({ [`PUT ${BASE}/settings`]: () => ok({ id: 3, effectiveFrom: '2026-12-01', baseSalaryVnd: 8200000 }) })
    await api.saveRate(RATE_INPUT)
    expect(calls[0]?.body).toEqual({
      effectiveFrom: '2026-12-01',
      baseSalaryVnd: 8_200_000,
      rateVndPerKg: 4_000,
      commissionPercent: 15,
      handlingFeeVndPerKg: 100,
      handlingDriverPercent: 60,
      kpiTargetKg: null,
      kpiBonusVnd: null,
    })
  })

  test('lương cứng riêng của một tài xế: PUT theo mã tài xế', async () => {
    const { api, calls } = payroll({ [`PUT ${BASE}/drivers/7/base-salary`]: () => ok({}) })
    await api.setBaseSalary({ personId: '7', period: '2026-12', baseSalaryVnd: 9_000_000 })
    expect(calls[0]).toMatchObject({ method: 'PUT', path: `${BASE}/drivers/7/base-salary`, body: { effectiveFrom: '2026-12-01', baseSalaryVnd: 9_000_000 } })
  })
})

describe('kỳ lương tài xế của công ty', () => {
  test('đọc kỳ: trường máy chủ bỏ trống là 0, mã tài xế thành chuỗi', async () => {
    const { api } = payroll({ [`GET ${PERIOD}`]: () => ok(PERIOD_DTO) })
    expect(await api.fetchPeriod('2026-11')).toEqual(PERIOD_MODEL)
  })

  test('kỳ chưa tính là null, lỗi khác vẫn là lỗi', async () => {
    expect(await payroll({ [`GET ${PERIOD}`]: () => fail(404, 'PAYROLL_PERIOD_NOT_FOUND') }).api.fetchPeriod('2026-11')).toBeNull()
    await expect(payroll({ [`GET ${PERIOD}`]: () => fail(403, 'FORBIDDEN') }).api.fetchPeriod('2026-11')).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })

  test('tính, chốt, mở chốt, xoá bản nháp đi đúng endpoint', async () => {
    const { api, calls } = payroll({
      [`POST ${PERIOD}/calculate`]: () => ok(PERIOD_DTO),
      [`POST ${PERIOD}/lock`]: () => ok({ ...PERIOD_DTO, status: 'LOCKED' }),
      [`POST ${PERIOD}/unlock`]: () => ok(PERIOD_DTO),
      [`DELETE ${PERIOD}`]: () => ok(null),
    })
    expect(await api.calculate('2026-11')).toEqual(PERIOD_MODEL)
    expect((await api.lock('2026-11')).status).toBe('LOCKED')
    await api.unlock('2026-11')
    await api.deleteDraft('2026-11')
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      `POST ${PERIOD}/calculate`,
      `POST ${PERIOD}/lock`,
      `POST ${PERIOD}/unlock`,
      `DELETE ${PERIOD}`,
    ])
  })

  test('phạt: PUT tiền và lý do, trả lại kỳ máy chủ vừa ghi', async () => {
    const { api, calls } = payroll({ [`PUT ${PERIOD}/drivers/7/penalty`]: () => ok(PERIOD_DTO) })
    expect(await api.setPenalty({ driverId: '7', period: '2026-11', penaltyVnd: 200_000, note: 'Giao trễ' })).toEqual(PERIOD_MODEL)
    expect(calls[0]?.body).toEqual({ penaltyVnd: 200_000, note: 'Giao trễ' })
  })

  test('phiếu một tài xế: thêm công thức bốc dỡ, phạt, và kg phương án cùng phần chia của từng chuyến', async () => {
    const { api } = payroll({
      [`GET ${PERIOD}/drivers/7`]: () =>
        ok({
          calculated: true,
          period: '2026-11',
          status: 'DRAFT',
          driverId: 7,
          driverName: 'Phạm Quốc Dũng',
          baseSalaryVnd: 8000000,
          totalKg: 1250,
          rateVndPerKg: 4000,
          commissionPercent: 15,
          kgAmountVnd: 750000,
          handlingFeeVndPerKg: '100',
          handlingDriverPercent: 60,
          handlingAmountVnd: 75000,
          penaltyVnd: 50000,
          penaltyNote: 'Giao trễ',
          totalSalaryVnd: 8775000,
          trips: [
            { tripId: 51, tripCode: 'TRIP-0051', planKg: '2500', sharePercent: 50, allocatedKg: 1250, kgAmountVnd: 750000, handlingAmountVnd: 75000, totalAmountVnd: 825000 },
          ],
        }),
    })
    expect(await api.fetchStatement('2026-11', '7')).toEqual({
      calculated: true,
      period: '2026-11',
      status: 'DRAFT',
      driverId: '7',
      driverName: 'Phạm Quốc Dũng',
      baseSalaryVnd: 8_000_000,
      totalKg: 1_250,
      rateVndPerKg: 4_000,
      commissionPercent: 15,
      kgAmountVnd: 750_000,
      handlingFeeVndPerKg: 100,
      handlingDriverPercent: 60,
      handlingAmountVnd: 75_000,
      penaltyVnd: 50_000,
      penaltyNote: 'Giao trễ',
      totalSalaryVnd: 8_775_000,
      trips: [
        {
          tripId: '51',
          tripCode: 'TRIP-0051',
          metricBasis: 'plan',
          planKg: 2_500,
          sharePercent: 50,
          allocatedKg: 1_250,
          kgAmountVnd: 750_000,
          handlingAmountVnd: 75_000,
          totalAmountVnd: 825_000,
        },
      ],
    })
  })

  test('phiếu chưa có dòng trong kỳ vẫn giữ tên tài xế', async () => {
    const { api } = payroll({ [`GET ${PERIOD}/drivers/7`]: () => ok({ calculated: false, period: '2026-11', status: 'DRAFT', driverId: 7, driverName: 'Phạm Quốc Dũng' }) })
    expect(await api.fetchStatement('2026-11', '7')).toEqual({ calculated: false, period: '2026-11', status: 'DRAFT', driverId: '7', driverName: 'Phạm Quốc Dũng' })
  })
})
