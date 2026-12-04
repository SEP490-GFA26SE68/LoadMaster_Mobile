import { fail, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpCompanyWarehousePayrollApi } from './company-warehouse-payroll-http'

const BASE = '/api/company/warehouse-payroll'
const PERIOD = `${BASE}/periods/2026-11`

const PERIOD_DTO = {
  period: '2026-11',
  status: 'DRAFT',
  workers: [
    {
      workerId: 15,
      workerName: 'Lê Văn Kho',
      baseSalaryVnd: '7000000.00',
      loadedPackages: 184,
      loadedKg: '8600.50',
      loadedAmountVnd: '430025',
      kpiAchieved: true,
      kpiBonusVnd: 500000,
      totalSalaryVnd: '7930025',
    },
    { workerId: 16, workerName: 'Đỗ Thị Kho', baseSalaryVnd: 7000000, loadedPackages: 0, loadedKg: 0, loadedAmountVnd: 0, totalSalaryVnd: 7000000 },
  ],
}

const PERIOD_MODEL = {
  period: '2026-11',
  status: 'DRAFT',
  workers: [
    {
      workerId: '15',
      workerName: 'Lê Văn Kho',
      baseSalaryVnd: 7_000_000,
      loadedPackages: 184,
      loadedKg: 8_600.5,
      loadedAmountVnd: 430_025,
      kpiAchieved: true,
      kpiBonusVnd: 500_000,
      penaltyVnd: 0,
      penaltyNote: null,
      totalSalaryVnd: 7_930_025,
    },
    {
      workerId: '16',
      workerName: 'Đỗ Thị Kho',
      baseSalaryVnd: 7_000_000,
      loadedPackages: 0,
      loadedKg: 0,
      loadedAmountVnd: 0,
      kpiAchieved: null,
      kpiBonusVnd: 0,
      penaltyVnd: 0,
      penaltyNote: null,
      totalSalaryVnd: 7_000_000,
    },
  ],
}

function payroll(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpCompanyWarehousePayrollApi({ client: () => client }) }
}

describe('mức lương kho của công ty', () => {
  test('danh sách phiên bản: số dạng chuỗi, trường KPI vắng là không dùng KPI; phiên bản mới nhất đứng đầu', async () => {
    const { api, calls } = payroll({
      [`GET ${BASE}/settings`]: () =>
        ok([
          { id: 1, effectiveFrom: '2026-09-01', baseSalaryVnd: 6500000, rateVndPerKg: '45.5', periodStatus: 'LOCKED' },
          { id: 2, effectiveFrom: '2026-11-01', baseSalaryVnd: '7000000.00', rateVndPerKg: 50, kpiTargetKg: '20000', kpiBonusVnd: 500000 },
        ]),
    })
    expect(await api.listRates()).toEqual([
      { id: '2', period: '2026-11', baseSalaryVnd: 7_000_000, rateVndPerKg: 50, kpiTargetKg: 20_000, kpiBonusVnd: 500_000, periodStatus: null },
      { id: '1', period: '2026-09', baseSalaryVnd: 6_500_000, rateVndPerKg: 45.5, kpiTargetKg: null, kpiBonusVnd: null, periodStatus: 'LOCKED' },
    ])
    expect(calls[0]).toMatchObject({ method: 'GET', path: `${BASE}/settings` })
  })

  test('lưu phiên bản: gửi ngày đầu tháng áp dụng, KPI để trống gửi null', async () => {
    const { api, calls } = payroll({
      [`PUT ${BASE}/settings`]: () => ok({ id: 3, effectiveFrom: '2026-12-01', baseSalaryVnd: 7200000, rateVndPerKg: 55, periodStatus: null }),
    })
    const saved = await api.saveRate({ period: '2026-12', baseSalaryVnd: 7_200_000, rateVndPerKg: 55, kpiTargetKg: null, kpiBonusVnd: null })
    expect(calls[0]?.body).toEqual({ effectiveFrom: '2026-12-01', baseSalaryVnd: 7_200_000, rateVndPerKg: 55, kpiTargetKg: null, kpiBonusVnd: null })
    expect(saved).toEqual({ id: '3', period: '2026-12', baseSalaryVnd: 7_200_000, rateVndPerKg: 55, kpiTargetKg: null, kpiBonusVnd: null, periodStatus: null })
  })

  test('lương cứng riêng của một người: PUT theo mã người, kèm ngày đầu tháng áp dụng', async () => {
    const { api, calls } = payroll({
      [`PUT ${BASE}/workers/15/base-salary`]: () => ok({ id: 9, workerId: 15, workerName: 'Lê Văn Kho', effectiveFrom: '2026-12-01', baseSalaryVnd: '8000000' }),
    })
    await api.setBaseSalary({ personId: '15', period: '2026-12', baseSalaryVnd: 8_000_000 })
    expect(calls[0]).toMatchObject({ method: 'PUT', path: `${BASE}/workers/15/base-salary`, body: { effectiveFrom: '2026-12-01', baseSalaryVnd: 8_000_000 } })
  })
})

describe('kỳ lương kho của công ty', () => {
  test('đọc kỳ: đủ các dòng nhân viên, mã người thành chuỗi', async () => {
    const { api, calls } = payroll({ [`GET ${PERIOD}`]: () => ok(PERIOD_DTO) })
    expect(await api.fetchPeriod('2026-11')).toEqual(PERIOD_MODEL)
    expect(calls[0]).toMatchObject({ method: 'GET', path: PERIOD })
  })

  test('kỳ chưa tính (PAYROLL_PERIOD_NOT_FOUND) là null, không phải lỗi', async () => {
    const { api } = payroll({ [`GET ${PERIOD}`]: () => fail(404, 'PAYROLL_PERIOD_NOT_FOUND') })
    expect(await api.fetchPeriod('2026-11')).toBeNull()
  })

  test('lỗi khác khi đọc kỳ vẫn là lỗi, giữ mã của máy chủ', async () => {
    const { api } = payroll({ [`GET ${PERIOD}`]: () => fail(403, 'FORBIDDEN') })
    await expect(api.fetchPeriod('2026-11')).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 })
  })

  test('tính, chốt, mở chốt: POST rồi trả lại kỳ máy chủ vừa ghi', async () => {
    const { api, calls } = payroll({
      [`POST ${PERIOD}/calculate`]: () => ok(PERIOD_DTO),
      [`POST ${PERIOD}/lock`]: () => ok({ ...PERIOD_DTO, status: 'LOCKED' }),
      [`POST ${PERIOD}/unlock`]: () => ok(PERIOD_DTO),
    })
    expect(await api.calculate('2026-11')).toEqual(PERIOD_MODEL)
    expect(await api.lock('2026-11')).toEqual({ ...PERIOD_MODEL, status: 'LOCKED' })
    expect(await api.unlock('2026-11')).toEqual(PERIOD_MODEL)
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([`POST ${PERIOD}/calculate`, `POST ${PERIOD}/lock`, `POST ${PERIOD}/unlock`])
  })

  test('chưa có mức lương thì máy chủ không tính: lỗi giữ mã', async () => {
    const { api } = payroll({ [`POST ${PERIOD}/calculate`]: () => fail(409, 'PAYROLL_RATE_NOT_CONFIGURED') })
    await expect(api.calculate('2026-11')).rejects.toMatchObject({ code: 'PAYROLL_RATE_NOT_CONFIGURED', status: 409 })
  })

  test('xoá bản nháp: DELETE kỳ', async () => {
    const { api, calls } = payroll({ [`DELETE ${PERIOD}`]: () => ok(null) })
    await api.deleteDraft('2026-11')
    expect(calls[0]).toMatchObject({ method: 'DELETE', path: PERIOD })
  })

  test('phiếu của một nhân viên: cùng kiểu với phiếu nhân viên kho tự xem', async () => {
    const { api, calls } = payroll({
      [`GET ${PERIOD}/workers/15`]: () =>
        ok({
          calculated: true,
          period: '2026-11',
          status: 'DRAFT',
          workerId: 15,
          workerName: 'Lê Văn Kho',
          baseSalaryVnd: 7000000,
          loadedPackages: 64,
          loadedKg: '3420',
          rateVndPerKg: 50,
          loadedAmountVnd: 171000,
          totalSalaryVnd: 7171000,
          trips: [{ tripId: 51, tripCode: 'TRIP-0051', loadedDate: '2026-11-03', loadedPackages: 64, loadedKg: 3420 }],
        }),
    })
    expect(await api.fetchWorker('2026-11', '15')).toEqual({
      calculated: true,
      period: '2026-11',
      status: 'DRAFT',
      workerId: '15',
      workerName: 'Lê Văn Kho',
      baseSalaryVnd: 7_000_000,
      loadedPackages: 64,
      loadedKg: 3_420,
      rateVndPerKg: 50,
      loadedAmountVnd: 171_000,
      totalSalaryVnd: 7_171_000,
      trips: [{ tripId: '51', tripCode: 'TRIP-0051', loadedDate: '2026-11-03', loadedPackages: 64, loadedKg: 3_420 }],
    })
    expect(calls[0]).toMatchObject({ method: 'GET', path: `${PERIOD}/workers/15` })
  })
})
