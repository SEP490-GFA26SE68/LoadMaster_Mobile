import { fail, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpCompanyDispatcherPayrollApi } from './company-dispatcher-payroll-http'

const BASE = '/api/company/dispatcher-payroll'
const PERIOD = `${BASE}/periods/2026-11`

const ROW_DTO = {
  dispatcherId: 3,
  dispatcherName: 'Nguyễn Thanh Tùng',
  baseSalaryVnd: '9000000.00',
  overtimeDays: 4,
  overtimeAmountVnd: '480000',
  kpiAmountVnd: 1000000,
  penaltyVnd: 0,
  penaltyNote: null,
  totalSalaryVnd: 10480000,
}
const PERIOD_DTO = { period: '2026-11', status: 'DRAFT', kpiAmountVnd: '1000000', dispatchers: [ROW_DTO] }
const ROW = {
  dispatcherId: '3',
  dispatcherName: 'Nguyễn Thanh Tùng',
  baseSalaryVnd: 9_000_000,
  overtimeDays: 4,
  overtimeAmountVnd: 480_000,
  kpiAmountVnd: 1_000_000,
  penaltyVnd: 0,
  penaltyNote: null,
  totalSalaryVnd: 10_480_000,
}
const PERIOD_MODEL = { period: '2026-11', status: 'DRAFT', kpiAmountVnd: 1_000_000, dispatchers: [ROW] }

function payroll(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpCompanyDispatcherPayrollApi({ client: () => client }) }
}

describe('mức lương điều phối của công ty', () => {
  test('danh sách phiên bản, mới nhất đứng đầu', async () => {
    const { api } = payroll({
      [`GET ${BASE}/settings`]: () =>
        ok([
          { id: 1, effectiveFrom: '2026-05-01', baseSalaryVnd: 9000000, periodStatus: 'LOCKED' },
          { id: 2, effectiveFrom: '2026-11-01', baseSalaryVnd: 9500000, overtimeVndPerHour: '60000', overtimeHoursPerDay: 2.5, overtimeDaysPerMonth: 4, kpiAmountVnd: 1000000 },
        ]),
    })
    expect(await api.listRates()).toEqual([
      { id: '2', period: '2026-11', baseSalaryVnd: 9_500_000, overtimeVndPerHour: 60_000, overtimeHoursPerDay: 2.5, overtimeDaysPerMonth: 4, kpiAmountVnd: 1_000_000, periodStatus: null },
      { id: '1', period: '2026-05', baseSalaryVnd: 9_000_000, overtimeVndPerHour: 0, overtimeHoursPerDay: 0, overtimeDaysPerMonth: 0, kpiAmountVnd: 0, periodStatus: 'LOCKED' },
    ])
  })

  test('lưu phiên bản và lương cứng riêng: gửi ngày đầu tháng áp dụng', async () => {
    const { api, calls } = payroll({
      [`PUT ${BASE}/settings`]: () => ok({ id: 3, effectiveFrom: '2026-12-01', baseSalaryVnd: 9500000 }),
      [`PUT ${BASE}/dispatchers/3/base-salary`]: () => ok({}),
    })
    await api.saveRate({ period: '2026-12', baseSalaryVnd: 9_500_000, overtimeVndPerHour: 60_000, overtimeHoursPerDay: 2, overtimeDaysPerMonth: 4, kpiAmountVnd: 0 })
    await api.setBaseSalary({ personId: '3', period: '2026-12', baseSalaryVnd: 10_000_000 })
    expect(calls[0]?.body).toEqual({
      effectiveFrom: '2026-12-01',
      baseSalaryVnd: 9_500_000,
      overtimeVndPerHour: 60_000,
      overtimeHoursPerDay: 2,
      overtimeDaysPerMonth: 4,
      kpiAmountVnd: 0,
    })
    expect(calls[1]).toMatchObject({ path: `${BASE}/dispatchers/3/base-salary`, body: { effectiveFrom: '2026-12-01', baseSalaryVnd: 10_000_000 } })
  })
})

describe('kỳ lương điều phối của công ty', () => {
  test('đọc kỳ kèm tiền KPI của mức lương; kỳ chưa tính là null', async () => {
    expect(await payroll({ [`GET ${PERIOD}`]: () => ok(PERIOD_DTO) }).api.fetchPeriod('2026-11')).toEqual(PERIOD_MODEL)
    expect(await payroll({ [`GET ${PERIOD}`]: () => fail(404, 'PAYROLL_PERIOD_NOT_FOUND') }).api.fetchPeriod('2026-11')).toBeNull()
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
    expect(calls.map((call) => call.method)).toEqual(['POST', 'POST', 'POST', 'DELETE'])
  })

  test('sửa dòng của một người: gửi số ngày tăng ca và tiền KPI, trả lại kỳ', async () => {
    const { api, calls } = payroll({ [`PUT ${PERIOD}/dispatchers/3`]: () => ok(PERIOD_DTO) })
    expect(await api.updateLine({ dispatcherId: '3', period: '2026-11', overtimeDays: 4, kpiAmountVnd: 1_000_000 })).toEqual(PERIOD_MODEL)
    expect(calls[0]?.body).toEqual({ overtimeDays: 4, kpiAmountVnd: 1_000_000 })
  })

  test('phiếu một điều phối viên: công thức tăng ca; chưa có dòng thì chỉ có tên', async () => {
    const path = `GET ${PERIOD}/dispatchers/3`
    const calculated = payroll({
      [path]: () => ok({ ...ROW_DTO, calculated: true, period: '2026-11', status: 'LOCKED', overtimeVndPerHour: 60000, overtimeHoursPerDay: '2' }),
    })
    expect(await calculated.api.fetchStatement('2026-11', '3')).toEqual({
      ...ROW,
      calculated: true,
      period: '2026-11',
      status: 'LOCKED',
      overtimeVndPerHour: 60_000,
      overtimeHoursPerDay: 2,
    })
    const missing = payroll({ [path]: () => ok({ calculated: false, period: '2026-11', dispatcherId: 3, dispatcherName: 'Nguyễn Thanh Tùng' }) })
    expect(await missing.api.fetchStatement('2026-11', '3')).toEqual({
      calculated: false,
      period: '2026-11',
      status: null,
      dispatcherId: '3',
      dispatcherName: 'Nguyễn Thanh Tùng',
    })
  })
})
