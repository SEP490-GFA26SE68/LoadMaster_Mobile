import { getMockDb, resetMockDb } from '@/data/mock-db'
import { SEED_PASSWORD } from '@/lib/mock-db'

import { currentPayrollPeriod, shiftPayrollPeriod } from '../payroll-period'
import { mockWarehousePayroll } from '../warehouse-payroll-mock'
import { mockCompanyWarehousePayrollApi } from './company-warehouse-payroll-mock'

const MANAGER = 'quanly@loadmaster.vn'
const OTHER_MANAGER = 'quanly@phuongnam.vn'
const WORKER = 'kho@loadmaster.vn'
const HAI = 'US-0003'
const HANH = 'US-0011'

const current = currentPayrollPeriod()
const previous = shiftPayrollPeriod(current, -1)
const next = shiftPayrollPeriod(current, 1)

const api = mockCompanyWarehousePayrollApi()
const signIn = (email: string) => getMockDb().authenticate(email, SEED_PASSWORD)
const row = async (workerId: string) => (await api.fetchPeriod(current))?.workers.find((worker) => worker.workerId === workerId)

beforeEach(async () => {
  resetMockDb()
  await signIn(MANAGER)
})

describe('kỳ lương của kho mẫu', () => {
  test('tháng này là bản nháp, tháng trước đã chốt; mỗi nhân viên kho đang hoạt động của công ty một dòng, tài khoản bị khoá không có', async () => {
    const draft = await api.fetchPeriod(current)
    expect(draft?.status).toBe('DRAFT')
    expect(draft?.workers.map((worker) => worker.workerId).sort()).toEqual([HAI, HANH])
    const locked = await api.fetchPeriod(previous)
    expect(locked?.status).toBe('LOCKED')
    // 22.795,5 kg × 50 đ = 1.139.775 đ; đạt chỉ tiêu 20.000 kg nên thêm 500.000 đ
    expect(locked?.workers.find((worker) => worker.workerId === HAI)).toMatchObject({
      workerName: 'Lê Văn Hải',
      loadedKg: 22_795.5,
      loadedPackages: 490,
      loadedAmountVnd: 1_139_775,
      kpiAchieved: true,
      kpiBonusVnd: 500_000,
      totalSalaryVnd: 8_639_775,
    })
  })

  test('kỳ chưa tính là null; tính xong có bản nháp, xoá bản nháp thì về null', async () => {
    const old = shiftPayrollPeriod(current, -3)
    expect(await api.fetchPeriod(old)).toBeNull()
    expect(await api.calculate(old)).toMatchObject({ period: old, status: 'DRAFT' })
    expect(await api.fetchPeriod(old)).toMatchObject({ status: 'DRAFT' })
    await api.deleteDraft(old)
    expect(await api.fetchPeriod(old)).toBeNull()
  })

  test('kỳ đã chốt không tính lại, không xoá được; đổi về nháp rồi thì được', async () => {
    await expect(api.calculate(previous)).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
    await expect(api.deleteDraft(previous)).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
    expect(await api.unlock(previous)).toMatchObject({ status: 'DRAFT' })
    expect(await api.calculate(previous)).toMatchObject({ status: 'DRAFT' })
  })

  test('chốt kỳ chưa tính là không tìm thấy kỳ; không chốt tháng sau', async () => {
    await expect(api.lock(shiftPayrollPeriod(current, -3))).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_NOT_FOUND' })
    await api.calculate(next)
    await expect(api.lock(next)).rejects.toMatchObject({ code: 'PAYROLL_FUTURE_PERIOD_CANNOT_LOCK' })
  })

  test('phiếu của một nhân viên có các chuyến; kỳ chưa tính chỉ có lương cứng; người ngoài kho của công ty là không tìm thấy', async () => {
    expect(await api.fetchWorker(previous, HAI)).toMatchObject({ calculated: true, status: 'LOCKED', trips: expect.arrayContaining([expect.objectContaining({ tripCode: 'TRIP-2610-15' })]) })
    expect(await api.fetchWorker(shiftPayrollPeriod(current, -3), HAI)).toMatchObject({ calculated: false, status: null, baseSalaryVnd: 7_000_000 })
    await expect(api.fetchWorker(previous, 'US-0015')).rejects.toMatchObject({ code: 'USER_NOT_FOUND' })
  })

  test('công ty chưa có mức lương không tính được kỳ nào', async () => {
    await signIn(OTHER_MANAGER)
    expect(await api.listRates()).toEqual([])
    await expect(api.calculate(current)).rejects.toMatchObject({ code: 'PAYROLL_RATE_NOT_CONFIGURED' })
  })
})

describe('mức lương của kho mẫu', () => {
  const rate = { baseSalaryVnd: 7_500_000, rateVndPerKg: 60, kpiTargetKg: null, kpiBonusVnd: null }

  test('phiên bản mới chỉ từ tháng sau; công ty chưa có phiên bản nào được áp dụng từ tháng này', async () => {
    await expect(api.saveRate({ ...rate, period: current })).rejects.toMatchObject({ code: 'PAYROLL_RATE_EFFECTIVE_DATE_TOO_EARLY' })
    expect(await api.saveRate({ ...rate, period: next })).toMatchObject({ period: next, rateVndPerKg: 60 })
    expect((await api.listRates())[0]).toMatchObject({ period: next })
    await signIn(OTHER_MANAGER)
    expect(await api.saveRate({ ...rate, period: current })).toMatchObject({ period: current })
  })

  test('lưu lại tháng đã có phiên bản là ghi đè, không thêm phiên bản', async () => {
    await api.saveRate({ ...rate, period: next })
    await api.saveRate({ ...rate, period: next, rateVndPerKg: 65 })
    const saved = (await api.listRates()).filter((item) => item.period === next)
    expect(saved).toHaveLength(1)
    expect(saved[0]?.rateVndPerKg).toBe(65)
  })

  test('tháng đã chốt thì phiên bản của nó không ghi đè được', async () => {
    await signIn(OTHER_MANAGER)
    await api.saveRate({ ...rate, period: current })
    await api.calculate(current)
    await api.lock(current)
    await expect(api.saveRate({ ...rate, period: current, rateVndPerKg: 1 })).rejects.toMatchObject({ code: 'PAYROLL_PERIOD_LOCKED' })
    expect((await api.listRates())[0]).toMatchObject({ rateVndPerKg: 60, periodStatus: 'LOCKED' })
  })

  test('có chỉ tiêu KPI thì phải có tiền thưởng', async () => {
    await expect(api.saveRate({ ...rate, period: next, kpiTargetKg: 10_000 })).rejects.toMatchObject({ code: 'PAYROLL_KPI_BONUS_REQUIRED' })
  })

  test('đổi phiên bản của tháng còn nháp thì bản nháp tính lại ngay', async () => {
    await signIn(OTHER_MANAGER)
    await api.saveRate({ ...rate, period: current })
    await api.calculate(current)
    await api.saveRate({ ...rate, period: current, baseSalaryVnd: 9_000_000 })
    expect((await api.fetchPeriod(current))?.workers[0]?.baseSalaryVnd).toBe(9_000_000)
  })

  test('lương cứng riêng chỉ từ tháng sau, không bao giờ thấp hơn lương cứng chung', async () => {
    await expect(api.setBaseSalary({ personId: HAI, period: current, baseSalaryVnd: 9_000_000 })).rejects.toMatchObject({
      code: 'PAYROLL_RATE_EFFECTIVE_DATE_TOO_EARLY',
    })
    await api.setBaseSalary({ personId: HAI, period: next, baseSalaryVnd: 9_000_000 })
    await api.setBaseSalary({ personId: HANH, period: next, baseSalaryVnd: 1_000_000 })
    const workers = (await api.calculate(next)).workers
    expect(workers.find((worker) => worker.workerId === HAI)?.baseSalaryVnd).toBe(9_000_000)
    expect(workers.find((worker) => worker.workerId === HANH)?.baseSalaryVnd).toBe(7_000_000)
    expect((await row(HAI))?.baseSalaryVnd).toBe(7_000_000)
    await expect(api.setBaseSalary({ personId: 'US-0002', period: next, baseSalaryVnd: 9_000_000 })).rejects.toMatchObject({ code: 'USER_NOT_FOUND' })
  })
})

describe('phiếu nhân viên kho tự xem đọc cùng kỳ lương', () => {
  test('quản lý chốt tháng này thì phiếu của nhân viên hiện đủ; đổi về nháp thì chỉ còn lương cứng', async () => {
    await api.lock(current)
    await signIn(WORKER)
    expect(await mockWarehousePayroll(current)).toMatchObject({ calculated: true, status: 'LOCKED', workerId: HAI })
    await signIn(MANAGER)
    await api.unlock(current)
    await signIn(WORKER)
    expect(await mockWarehousePayroll(current)).toEqual({
      calculated: false,
      period: current,
      status: 'DRAFT',
      workerId: HAI,
      workerName: 'Lê Văn Hải',
      baseSalaryVnd: 7_000_000,
    })
  })

  test('chưa đăng nhập thì không đọc được gì', async () => {
    resetMockDb()
    await expect(api.listRates()).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
    await expect(mockWarehousePayroll(current)).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
  })
})
