import { fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'
import { TOUCH } from '@/theme/tokens'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import {
  calculateDriverPayroll,
  deleteDriverPayrollDraft,
  fetchDriverPayrollStatement,
  lockDriverPayroll,
  saveDriverPayrollRate,
  unlockDriverPayroll,
} from './company-driver-payroll-api'
import { CompanyDriverPayrollScreen } from './CompanyDriverPayrollScreen'

const current = currentPayrollPeriod()
const previous = shiftPayrollPeriod(current, -1)
const next = shiftPayrollPeriod(current, 1)
const first = shiftPayrollPeriod(current, -6)

const AMOUNT = 'Tiền phạt (đ)'
const NOTE = 'Lý do phạt'

function label(period: typeof current) {
  const { month, year } = payrollPeriodParts(period)
  return `Tháng ${month}/${year}`
}

async function open(driverId = 'US-0004', period = current) {
  await getMockDb().authenticate('quanly@loadmaster.vn', SEED_PASSWORD)
  await renderApp(<CompanyDriverPayrollScreen driverId={driverId} period={period} />, { auth: createMockAuth() })
  expect(await screen.findByRole('header', { name: 'Phiếu lương tài xế' })).toBeOnTheScreen()
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))
const type = (name: string, value: string) => fireEvent.changeText(screen.getByLabelText(name), value)

async function openPenalty(button = 'Nhập tiền phạt') {
  await fireEvent.press(await screen.findByRole('button', { name: button }))
  return screen.findByLabelText(AMOUNT)
}

async function penalty() {
  const statement = await fetchDriverPayrollStatement(current, 'US-0004')
  return statement.calculated ? { penaltyVnd: statement.penaltyVnd ?? 0, note: statement.penaltyNote ?? null } : null
}

describe('phiếu lương một tài xế do quản lý mở', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetNativeMocks()
  })

  test('bản nháp: đủ số của kỳ, công thức hoa hồng và từng chuyến', async () => {
    await open()
    expect(await screen.findByText('Phạm Quốc Dũng')).toBeOnTheScreen()
    expect(screen.getByText('Bản nháp')).toBeOnTheScreen()
    expect(screen.getAllByText(/^10\.442\.000/).length).toBeGreaterThan(0)
    expect(screen.getByText(/^4\.070.* × 4\.000.*\/kg × 15%$/)).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Chi tiết theo chuyến (3)' })).toBeOnTheScreen()
    expect(screen.getByText('TRIP-2611-01')).toBeOnTheScreen()
    expect(screen.getAllByText('Phần của tài xế: 100%')).toHaveLength(3)
    expect(screen.getByText(/^Khối lượng phương án: 1\.250/)).toBeOnTheScreen()
    expect(screen.getByText(/^Khối lượng của tài xế: 1\.250/)).toBeOnTheScreen()
    for (const name of ['Nhập tiền phạt', 'Điều chỉnh lương cứng']) expect(screen.getByRole('button', { name })).toHaveStyle({ minHeight: TOUCH })
  })

  test('tiền bốc dỡ của kỳ kèm phí và phần tài xế hưởng', async () => {
    await getMockDb().authenticate('quanly@loadmaster.vn', SEED_PASSWORD)
    const base = { baseSalaryVnd: 8_000_000, rateVndPerKg: 4_000, commissionPercent: 12.5, kpiTargetKg: 1_000, kpiBonusVnd: 200_000 }
    // Phiên bản đang dùng chỉ sửa được khi không kỳ nào tính theo nó còn chốt
    for (const period of [shiftPayrollPeriod(current, -2), previous]) await unlockDriverPayroll(period)
    await saveDriverPayrollRate({ period: first, ...base, handlingFeeVndPerKg: 100, handlingDriverPercent: 50 })
    await calculateDriverPayroll(current)
    await open()
    expect(await screen.findByText(/× 12,5%$/)).toBeOnTheScreen()
    expect(screen.getByText('Đạt chỉ tiêu')).toBeOnTheScreen()
    const statement = await fetchDriverPayrollStatement(current, 'US-0004')
    if (!statement.calculated) throw new Error('phiếu chưa được tính')
    const formula = screen.queryByText(/^Phí bốc dỡ 100.*\/kg, tài xế hưởng 50%$/)
    if ((statement.handlingAmountVnd ?? 0) > 0) expect(formula).toBeOnTheScreen()
    else expect(formula).toBeNull()
  })

  test('nhập tiền phạt ở bản nháp: thiếu lý do thì không lưu, đủ thì trừ vào tổng', async () => {
    await open()
    const field = await openPenalty()
    expect(screen.getByText(new RegExp(`trừ vào lương ${label(current)}`))).toBeOnTheScreen()
    expect(field.props.value).toBe('0')
    await type(AMOUNT, '300.000')
    await press('Lưu tiền phạt')
    expect(await screen.findByText('Có tiền phạt thì phải ghi lý do phạt.')).toBeOnTheScreen()
    expect(await penalty()).toEqual({ penaltyVnd: 0, note: null })

    await type(NOTE, 'Giao trễ hai điểm')
    await press('Lưu tiền phạt')
    expect(await screen.findByText('Đã lưu tiền phạt.')).toBeOnTheScreen()
    await waitFor(() => expect(screen.queryByLabelText(AMOUNT)).toBeNull())
    expect(await penalty()).toEqual({ penaltyVnd: 300_000, note: 'Giao trễ hai điểm' })
    expect((await screen.findAllByText(/^10\.142\.000/)).length).toBeGreaterThan(0)
    expect(screen.getByText('Giao trễ hai điểm')).toBeOnTheScreen()

    await openPenalty('Sửa tiền phạt')
    expect(screen.getByLabelText(NOTE).props.value).toBe('Giao trễ hai điểm')
    await type(AMOUNT, '0')
    await press('Lưu tiền phạt')
    expect(await screen.findByRole('button', { name: 'Nhập tiền phạt' })).toBeOnTheScreen()
    expect(await penalty()).toEqual({ penaltyVnd: 0, note: null })
  })

  test('kỳ đã chốt: xem đủ phiếu, không nhập phạt được', async () => {
    await open('US-0004', previous)
    expect(await screen.findByText('Đã chốt')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /tiền phạt/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Điều chỉnh lương cứng' })).toBeOnTheScreen()
  })

  test('bị từ chối thì tờ phạt giữ nguyên số đang nhập kèm câu lỗi', async () => {
    await open()
    await openPenalty()
    await type(AMOUNT, '50000')
    await type(NOTE, 'Thiếu chứng từ')
    await lockDriverPayroll(current)
    await press('Lưu tiền phạt')
    expect((await screen.findAllByText('Bảng lương đã chốt nên không thể thay đổi hoặc tính lại.')).length).toBeGreaterThan(0)
    expect(screen.queryByText('Đã lưu tiền phạt.')).toBeNull()
    expect(screen.getByLabelText(AMOUNT).props.value).toBe('50000')
    expect(screen.getByLabelText(NOTE).props.value).toBe('Thiếu chứng từ')
  })

  test('đặt lương cứng riêng từ tháng sau', async () => {
    await open()
    await fireEvent.press(await screen.findByRole('button', { name: 'Điều chỉnh lương cứng' }))
    expect(await screen.findByText(new RegExp(`Áp dụng từ ${label(next)} cho riêng tài xế này`))).toBeOnTheScreen()
    await type('Lương cứng mới (đ)', '8500000')
    await press('Lưu mức mới')
    expect(await screen.findByText(new RegExp(`8\\.500\\.000.*${label(next)}`))).toBeOnTheScreen()
  })

  test('tài xế chưa có trong bảng lương của kỳ: nói việc cần làm, không có số nào', async () => {
    await getMockDb().authenticate('quanly@loadmaster.vn', SEED_PASSWORD)
    await deleteDriverPayrollDraft(current)
    await open()
    expect(await screen.findByText('Tài xế này chưa có trong bảng lương của kỳ. Hãy tính lại bảng lương.')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /tiền phạt/ })).toBeNull()
    await press('Về bảng lương')
    expect(router.replace).toHaveBeenLastCalledWith('/company-payroll')
  })
})
