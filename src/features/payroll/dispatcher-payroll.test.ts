import { getMockDb, resetMockDb } from '@/data/mock-db'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { fakeDriverBackend, ok } from '@/test/driver-backend'

import { mockCompanyDispatcherPayrollApi } from './company/company-dispatcher-payroll-mock'
import { httpPayrollApi } from './payroll-http'
import { mockPayrollApi } from './payroll-mock'
import { currentPayrollPeriod, shiftPayrollPeriod } from './payroll-period'

const PATH = '/api/dispatcher/payroll'

describe('httpPayrollApi.fetchMyDispatcherPayroll', () => {
  test('gọi GET /api/dispatcher/payroll?period=YYYY-MM; đổi BigDecimal (số hoặc chuỗi) sang kiểu của app', async () => {
    const { calls, client } = fakeDriverBackend({
      [`GET ${PATH}`]: () =>
        ok({
          calculated: true,
          period: '2026-11',
          status: 'DRAFT',
          dispatcherId: 12,
          dispatcherName: 'Trần Thị Phối',
          baseSalaryVnd: '9000000.00',
          overtimeVndPerHour: 60000,
          overtimeHoursPerDay: '2.50',
          overtimeDays: 4,
          overtimeAmountVnd: '600000',
          kpiAmountVnd: 1000000,
          penaltyVnd: 0,
          penaltyNote: null,
          totalSalaryVnd: '10600000',
        }),
    })
    const statement = await httpPayrollApi({ client: () => client }).fetchMyDispatcherPayroll('2026-11')
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ method: 'GET', path: PATH, query: { period: '2026-11' } })
    expect(statement).toEqual({
      calculated: true,
      period: '2026-11',
      status: 'DRAFT',
      dispatcherId: '12',
      dispatcherName: 'Trần Thị Phối',
      baseSalaryVnd: 9_000_000,
      overtimeVndPerHour: 60_000,
      overtimeHoursPerDay: 2.5,
      overtimeDays: 4,
      overtimeAmountVnd: 600_000,
      kpiAmountVnd: 1_000_000,
      penaltyVnd: 0,
      penaltyNote: null,
      totalSalaryVnd: 10_600_000,
    })
  })

  test('kỳ chưa tính: máy chủ bỏ trạng thái thì là null', async () => {
    const { client } = fakeDriverBackend({
      [`GET ${PATH}`]: () => ok({ calculated: false, period: '2026-12', dispatcherId: 12, dispatcherName: 'Trần Thị Phối' }),
    })
    expect(await httpPayrollApi({ client: () => client }).fetchMyDispatcherPayroll('2026-12')).toEqual({
      calculated: false,
      period: '2026-12',
      status: null,
      dispatcherId: '12',
      dispatcherName: 'Trần Thị Phối',
    })
  })
})

describe('kho mẫu: phiếu lương của điều phối viên', () => {
  const current = currentPayrollPeriod()
  const signIn = (email: string) => getMockDb().authenticate(email, SEED_PASSWORD)

  beforeEach(() => resetMockDb())

  test('đọc đúng phiếu quản lý công ty thấy, kể cả bản nháp', async () => {
    await signIn('dieuphoi@loadmaster.vn')
    const mine = await mockPayrollApi().fetchMyDispatcherPayroll(current)
    expect(mine).toMatchObject({ calculated: true, status: 'DRAFT', dispatcherId: 'US-0001', totalSalaryVnd: 9_480_000 })

    await signIn('quanly@loadmaster.vn')
    expect(await mockCompanyDispatcherPayrollApi().fetchStatement(current, 'US-0001')).toEqual(mine)
  })

  test('kỳ chưa tính thì nói là chưa tính', async () => {
    await signIn('dieuphoi@loadmaster.vn')
    expect(await mockPayrollApi().fetchMyDispatcherPayroll(shiftPayrollPeriod(current, -5))).toMatchObject({
      calculated: false,
      status: null,
      dispatcherId: 'US-0001',
    })
  })
})
