import { getMockDb, resetMockDb } from '@/data/mock-db'
import { SEED_PASSWORD } from '@/lib/mock-db'

import { mockPayrollApi } from '../payroll-mock'
import { currentPayrollPeriod, shiftPayrollPeriod } from '../payroll-period'
import { mockCompanyDriverPayrollApi } from './company-driver-payroll-mock'
import type { DriverPayrollRateInput } from './company-driver-payroll-model'

const MANAGER = 'quanly@loadmaster.vn'
const DUNG = 'US-0004'
const LOC = 'US-0010'

const current = currentPayrollPeriod()
const previous = shiftPayrollPeriod(current, -1)
const next = shiftPayrollPeriod(current, 1)

const RATE: DriverPayrollRateInput = {
  period: next,
  baseSalaryVnd: 8_500_000,
  rateVndPerKg: 4_000,
  commissionPercent: 20,
  handlingFeeVndPerKg: 100,
  handlingDriverPercent: 50,
  kpiTargetKg: null,
  kpiBonusVnd: null,
}

const api = mockCompanyDriverPayrollApi()
const signIn = (email: string) => getMockDb().authenticate(email, SEED_PASSWORD)
const row = async (driverId: string, period = current) => (await api.fetchPeriod(period))?.drivers.find((driver) => driver.driverId === driverId)

beforeEach(async () => {
  resetMockDb()
  await signIn(MANAGER)
})

describe('kỳ lương tài xế của kho mẫu', () => {
  test('mỗi tài xế đang hoạt động một dòng, hoa hồng tính từ kg chuyến của tài xế đó', async () => {
    const draft = await api.fetchPeriod(current)
    expect(draft?.status).toBe('DRAFT')
    expect(draft?.drivers.map((driver) => driver.driverId).sort()).toEqual(['US-0004', 'US-0006', 'US-0007', 'US-0010'])
    expect(await row(DUNG)).toMatchObject({ totalKg: 4_070, kgAmountVnd: 2_442_000, handlingAmountVnd: 0, penaltyVnd: 0, totalSalaryVnd: 10_442_000 })
    expect(await row(LOC)).toMatchObject({ totalKg: 0, totalSalaryVnd: 8_000_000 })
    expect((await api.fetchPeriod(previous))?.status).toBe('LOCKED')
    expect(await api.fetchPeriod(next)).toBeNull()
  })

  test('phiếu một tài xế: từng chuyến có kg phương án và phần chia; kỳ chưa tính thì chỉ có tên', async () => {
    expect(await api.fetchStatement(current, DUNG)).toMatchObject({
      calculated: true,
      status: 'DRAFT',
      trips: [{ tripCode: 'TRIP-2611-01', planKg: 1_250, sharePercent: 100, allocatedKg: 1_250 }, {}, {}],
    })
    expect(await api.fetchStatement(next, DUNG)).toEqual({ calculated: false, period: next, status: null, driverId: DUNG, driverName: 'Phạm Quốc Dũng' })
    await expect(api.fetchStatement(next, 'US-0001')).rejects.toMatchObject({ code: 'USER_NOT_FOUND' })
  })

  test('phạt trừ vào tổng, giữ khi tính lại, bỏ phạt thì trả lại tổng cũ', async () => {
    await api.setPenalty({ driverId: DUNG, period: current, penaltyVnd: 300_000, note: ' Giao trễ ' })
    expect(await row(DUNG)).toMatchObject({ penaltyVnd: 300_000, penaltyNote: 'Giao trễ', totalSalaryVnd: 10_142_000 })
    await api.calculate(current)
    expect(await row(DUNG)).toMatchObject({ penaltyVnd: 300_000, totalSalaryVnd: 10_142_000 })
    await api.setPenalty({ driverId: DUNG, period: current, penaltyVnd: 0, note: null })
    expect(await row(DUNG)).toMatchObject({ penaltyVnd: 0, penaltyNote: null, totalSalaryVnd: 10_442_000 })
  })

  test('phạt thiếu lý do, quá tổng lương hay ở kỳ đã chốt đều bị từ chối', async () => {
    const penalty = { driverId: DUNG, period: current, penaltyVnd: 100_000, note: null }
    await expect(api.setPenalty(penalty)).rejects.toMatchObject({ code: 'PAYROLL_PENALTY_NOTE_REQUIRED' })
    await expect(api.setPenalty({ ...penalty, penaltyVnd: 10_442_001, note: 'Giao trễ' })).rejects.toMatchObject({ code: 'PAYROLL_PENALTY_EXCEEDS_SALARY' })
    await expect(api.setPenalty({ ...penalty, period: previous, note: 'Giao trễ' })).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
  })

  test('chốt rồi thì không tính lại, không xoá; kỳ tương lai không chốt được', async () => {
    await api.lock(current)
    await expect(api.calculate(current)).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
    await expect(api.deleteDraft(current)).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
    expect((await api.fetchPeriod(previous))?.status).toBe('LOCKED')
    await api.calculate(next)
    await expect(api.lock(next)).rejects.toMatchObject({ code: 'PAYROLL_FUTURE_PERIOD_CANNOT_LOCK' })
  })
})

describe('mức lương tài xế của kho mẫu', () => {
  test('phiên bản mới áp dụng từ tháng sau và tính lại bản nháp của tháng đó', async () => {
    await api.calculate(next)
    await api.saveRate(RATE)
    expect(await row(LOC, next)).toMatchObject({ baseSalaryVnd: 8_500_000 })
    expect(await row(LOC)).toMatchObject({ baseSalaryVnd: 8_000_000 })
    await expect(api.saveRate({ ...RATE, period: previous })).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
    await expect(api.saveRate({ ...RATE, period: current })).rejects.toMatchObject({ code: 'PAYROLL_RATE_EFFECTIVE_DATE_TOO_EARLY' })
  })

  test('phiên bản mà một kỳ đã chốt đang dùng thì không sửa được', async () => {
    const [seeded] = await api.listRates()
    await expect(api.saveRate({ ...RATE, period: seeded?.period ?? current })).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
  })

  test('có chỉ tiêu KPI thì phải có tiền thưởng', async () => {
    await expect(api.saveRate({ ...RATE, kpiTargetKg: 20_000, kpiBonusVnd: null })).rejects.toMatchObject({ code: 'PAYROLL_KPI_BONUS_REQUIRED' })
  })

  test('lương cứng riêng không thấp hơn mức chung, chỉ áp dụng từ tháng sau', async () => {
    await api.setBaseSalary({ personId: DUNG, period: next, baseSalaryVnd: 9_000_000 })
    await api.setBaseSalary({ personId: LOC, period: next, baseSalaryVnd: 1_000_000 })
    await api.calculate(next)
    expect(await row(DUNG, next)).toMatchObject({ baseSalaryVnd: 9_000_000 })
    expect(await row(LOC, next)).toMatchObject({ baseSalaryVnd: 8_000_000 })
    await expect(api.setBaseSalary({ personId: DUNG, period: current, baseSalaryVnd: 9_000_000 })).rejects.toMatchObject({
      code: 'PAYROLL_RATE_EFFECTIVE_DATE_TOO_EARLY',
    })
  })
})

test('phiếu tài xế tự xem đọc cùng dữ liệu quản lý vừa ghi', async () => {
  await api.setPenalty({ driverId: DUNG, period: current, penaltyVnd: 300_000, note: 'Giao trễ' })
  await api.lock(current)
  await signIn('taixe@loadmaster.vn')
  expect(await mockPayrollApi().fetchMyPayroll(current)).toMatchObject({ status: 'LOCKED', penaltyVnd: 300_000, penaltyNote: 'Giao trễ', totalSalaryVnd: 10_142_000 })
})
