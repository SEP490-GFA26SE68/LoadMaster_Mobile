import { getMockDb, resetMockDb } from '@/data/mock-db'
import { SEED_PASSWORD } from '@/lib/mock-db'

import { currentPayrollPeriod, shiftPayrollPeriod } from '../payroll-period'
import { mockCompanyDispatcherPayrollApi } from './company-dispatcher-payroll-mock'
import { daysInPeriod, kpiBonusOf, type DispatcherPayrollRate } from './company-dispatcher-payroll-model'

const TUNG = 'US-0001'
const ANH = 'US-0009'

const current = currentPayrollPeriod()
const previous = shiftPayrollPeriod(current, -1)
const next = shiftPayrollPeriod(current, 1)

const RATE = { period: next, baseSalaryVnd: 9_500_000, overtimeVndPerHour: 70_000, overtimeHoursPerDay: 2, overtimeDaysPerMonth: 5, kpiAmountVnd: 1_200_000 }

const api = mockCompanyDispatcherPayrollApi()
const signIn = (email: string) => getMockDb().authenticate(email, SEED_PASSWORD)
const row = async (dispatcherId: string, period = current) =>
  (await api.fetchPeriod(period))?.dispatchers.find((item) => item.dispatcherId === dispatcherId)

beforeEach(async () => {
  resetMockDb()
  await signIn('quanly@loadmaster.vn')
})

describe('kỳ lương điều phối của kho mẫu', () => {
  test('dòng mới lấy số ngày tăng ca mặc định và chưa đạt KPI', async () => {
    const draft = await api.fetchPeriod(current)
    expect(draft).toMatchObject({ status: 'DRAFT', kpiAmountVnd: 1_000_000 })
    expect(draft?.dispatchers.map((item) => item.dispatcherId).sort()).toEqual([TUNG, ANH])
    expect(await row(TUNG)).toMatchObject({ overtimeDays: 4, overtimeAmountVnd: 480_000, kpiAmountVnd: 0, totalSalaryVnd: 9_480_000 })
    expect(await row(TUNG, previous)).toMatchObject({ overtimeDays: 6, overtimeAmountVnd: 720_000, kpiAmountVnd: 1_000_000, totalSalaryVnd: 10_720_000 })
  })

  test('sửa ngày tăng ca và KPI tính lại dòng đó, tính lại bảng vẫn giữ', async () => {
    await api.updateLine({ dispatcherId: ANH, period: current, overtimeDays: 10, kpiAmountVnd: 1_000_000 })
    expect(await row(ANH)).toMatchObject({ overtimeDays: 10, overtimeAmountVnd: 1_200_000, kpiAmountVnd: 1_000_000, totalSalaryVnd: 11_200_000 })
    await api.calculate(current)
    expect(await row(ANH)).toMatchObject({ overtimeDays: 10, kpiAmountVnd: 1_000_000 })
  })

  test('kỳ đã chốt vẫn sửa được dòng; số ngày quá tháng bị từ chối', async () => {
    const changed = await api.updateLine({ dispatcherId: TUNG, period: previous, overtimeDays: 0, kpiAmountVnd: 0 })
    expect(changed).toMatchObject({ status: 'LOCKED' })
    expect(await row(TUNG, previous)).toMatchObject({ overtimeDays: 0, totalSalaryVnd: 9_000_000 })
    await expect(
      api.updateLine({ dispatcherId: TUNG, period: current, overtimeDays: daysInPeriod(current) + 1, kpiAmountVnd: 0 }),
    ).rejects.toMatchObject({ code: 'PAYROLL_INVALID_OVERTIME_DAYS' })
  })

  test('chốt một tháng thì tháng đang chốt khác về bản nháp', async () => {
    await api.lock(current)
    expect((await api.fetchPeriod(current))?.status).toBe('LOCKED')
    expect((await api.fetchPeriod(previous))?.status).toBe('DRAFT')
  })

  test('phiếu một người có công thức tăng ca; kỳ chưa tính thì chỉ có tên', async () => {
    expect(await api.fetchStatement(previous, TUNG)).toMatchObject({ calculated: true, status: 'LOCKED', overtimeVndPerHour: 60_000, overtimeHoursPerDay: 2 })
    expect(await api.fetchStatement(next, TUNG)).toEqual({ calculated: false, period: next, status: null, dispatcherId: TUNG, dispatcherName: 'Nguyễn Thanh Tùng' })
  })
})

describe('mức lương điều phối của kho mẫu', () => {
  test('phiên bản đã có sửa được dù kỳ đã chốt, bản nháp đang dùng nó tính lại', async () => {
    const [seeded] = await api.listRates()
    await api.saveRate({ ...RATE, period: seeded?.period ?? current })
    expect(await row(TUNG)).toMatchObject({ baseSalaryVnd: 9_500_000, overtimeDays: 4, overtimeAmountVnd: 560_000 })
    expect(await row(TUNG, previous)).toMatchObject({ baseSalaryVnd: 9_000_000 })
    await expect(api.saveRate({ ...RATE, period: previous })).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
  })

  test('công ty khác chưa có mức lương thì không tính được', async () => {
    await signIn('quanly@phuongnam.vn')
    expect(await api.listRates()).toEqual([])
    await expect(api.calculate(current)).rejects.toMatchObject({ code: 'PAYROLL_RATE_NOT_CONFIGURED' })
  })
})

test('tiền KPI của kỳ: ưu tiên số máy chủ trả, không có thì theo phiên bản đang áp dụng', () => {
  const rate = (id: string, period: DispatcherPayrollRate['period'], kpiAmountVnd: number): DispatcherPayrollRate => ({ ...RATE, id, period, kpiAmountVnd, periodStatus: null })
  const rates = [rate('1', '2026-05', 800_000), rate('2', '2026-10', 1_000_000)]
  expect(kpiBonusOf('2026-11', rates, 1_500_000)).toBe(1_500_000)
  expect(kpiBonusOf('2026-11', rates, 0)).toBe(1_000_000)
  expect(kpiBonusOf('2026-06', rates, 0)).toBe(800_000)
  expect(kpiBonusOf('2026-04', rates, 0)).toBe(0)
})
