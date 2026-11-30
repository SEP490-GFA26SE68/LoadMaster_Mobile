import { fireEvent, screen, waitFor } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'
import { TOUCH } from '@/theme/tokens'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import {
  calculateDispatcherPayroll,
  fetchDispatcherPayrollStatement,
  lockDispatcherPayroll,
  saveDispatcherPayrollRate,
} from './company-dispatcher-payroll-api'
import { PAYROLL_SOURCES } from './company-payroll-sources'
import { CompanyDispatcherPayrollScreen } from './CompanyDispatcherPayrollScreen'

const current = currentPayrollPeriod()
const previous = shiftPayrollPeriod(current, -1)
const next = shiftPayrollPeriod(current, 1)
const first = shiftPayrollPeriod(current, -6)

const DAYS = 'Ngày tăng ca'

function label(period: typeof current) {
  const { month, year } = payrollPeriodParts(period)
  return `Tháng ${month}/${year}`
}

async function open(dispatcherId = 'US-0001', period = current) {
  await getMockDb().authenticate('quanly@loadmaster.vn', SEED_PASSWORD)
  await renderApp(<CompanyDispatcherPayrollScreen dispatcherId={dispatcherId} period={period} />, { auth: createMockAuth() })
  expect(await screen.findByRole('header', { name: 'Phiếu lương điều phối' })).toBeOnTheScreen()
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))
const type = (name: string, value: string) => fireEvent.changeText(screen.getByLabelText(name), value)

async function openLine() {
  const action = await screen.findByRole('button', { name: 'Chấm tăng ca và KPI' })
  await waitFor(() => expect(action).toBeEnabled())
  await fireEvent.press(screen.getByRole('button', { name: 'Chấm tăng ca và KPI' }))
  return screen.findByLabelText(DAYS)
}

async function line(period = current) {
  const statement = await fetchDispatcherPayrollStatement(period, 'US-0001')
  return statement.calculated ? { days: statement.overtimeDays, kpi: statement.kpiAmountVnd, total: statement.totalSalaryVnd } : null
}

describe('phiếu lương một điều phối viên do quản lý mở', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetNativeMocks()
  })

  test('bản nháp: lương cứng, tăng ca kèm công thức, KPI', async () => {
    await open()
    expect(await screen.findByText('Nguyễn Thanh Tùng')).toBeOnTheScreen()
    expect(screen.getByText('Bản nháp')).toBeOnTheScreen()
    expect(screen.getAllByText(/^9\.480\.000/).length).toBeGreaterThan(0)
    expect(screen.getByText(/^60\.000.*\/giờ × 2 giờ\/ngày × 4 ngày$/)).toBeOnTheScreen()
    expect(screen.getByText('Không đạt')).toBeOnTheScreen()
    for (const name of ['Chấm tăng ca và KPI', 'Điều chỉnh lương cứng']) expect(screen.getByRole('button', { name })).toHaveStyle({ minHeight: TOUCH })
  })

  test('chấm ngày tăng ca và KPI Đạt: lương tính lại ngay', async () => {
    await open()
    const field = await openLine()
    expect(field.props.value).toBe('4')
    expect(screen.getByText(new RegExp(`Áp dụng cho ${label(current)}`))).toBeOnTheScreen()
    expect(screen.getByRole('radio', { name: /Không đạt/, checked: true })).toBeOnTheScreen()
    await type(DAYS, '40')
    await press('Lưu')
    expect(await screen.findByText('Nhập số ngày nguyên, không quá số ngày của tháng.')).toBeOnTheScreen()
    expect(await line()).toEqual({ days: 4, kpi: 0, total: 9_480_000 })

    await type(DAYS, '5')
    await fireEvent.press(screen.getByRole('radio', { name: /Thưởng 1\.000\.000/ }))
    await press('Lưu')
    expect(await screen.findByText('Đã lưu tăng ca và KPI.')).toBeOnTheScreen()
    await waitFor(() => expect(screen.queryByLabelText(DAYS)).toBeNull())
    expect(await line()).toEqual({ days: 5, kpi: 1_000_000, total: 10_600_000 })
    expect((await screen.findAllByText(/^10\.600\.000/)).length).toBeGreaterThan(0)
  })

  test('kỳ đã chốt vẫn chấm được, kèm lời báo; không đặt lương cứng riêng', async () => {
    await open('US-0001', previous)
    expect(await screen.findByText('Đã chốt')).toBeOnTheScreen()
    expect(screen.getAllByText(/^10\.720\.000/).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Điều chỉnh lương cứng' })).toBeNull()
    await openLine()
    expect(screen.getByText('Kỳ này đã chốt: điều phối viên thấy số mới ngay khi bạn lưu.')).toBeOnTheScreen()
    await type(DAYS, '3')
    await press('Lưu')
    expect(await screen.findByText('Đã lưu tăng ca và KPI.')).toBeOnTheScreen()
    expect(await line(previous)).toMatchObject({ days: 3, kpi: 1_000_000 })
  })

  test('mức lương không có tiền KPI: chọn Đạt bị từ chối kèm lý do', async () => {
    await getMockDb().authenticate('quanly@loadmaster.vn', SEED_PASSWORD)
    await saveDispatcherPayrollRate({
      period: first,
      baseSalaryVnd: 9_000_000,
      overtimeVndPerHour: 60_000,
      overtimeHoursPerDay: 2,
      overtimeDaysPerMonth: 4,
      kpiAmountVnd: 0,
    })
    await calculateDispatcherPayroll(current)
    await open()
    await openLine()
    await fireEvent.press(screen.getByRole('radio', { name: 'Đạt' }))
    await press('Lưu')
    expect(await screen.findByText(/^Mức lương của tháng này chưa có số tiền KPI khi đạt/)).toBeOnTheScreen()
    expect(await line()).toMatchObject({ kpi: 0 })
  })

  test('đặt lương cứng riêng từ tháng sau ở bản nháp', async () => {
    await open()
    await fireEvent.press(await screen.findByRole('button', { name: 'Điều chỉnh lương cứng' }))
    expect(await screen.findByText(new RegExp(`Áp dụng từ ${label(next)} cho riêng điều phối viên này`))).toBeOnTheScreen()
    await type('Lương cứng mới (đ)', '9500000')
    await press('Lưu mức mới')
    expect(await screen.findByText(new RegExp(`9\\.500\\.000.*${label(next)}`))).toBeOnTheScreen()
  })

  test('kỳ vừa chốt lúc đang nhập lương cứng: tờ giữ nguyên số kèm câu lỗi', async () => {
    await open()
    await fireEvent.press(await screen.findByRole('button', { name: 'Điều chỉnh lương cứng' }))
    await screen.findByLabelText('Lương cứng mới (đ)')
    await type('Lương cứng mới (đ)', '9500000')
    await lockDispatcherPayroll(current)
    const refused = jest.spyOn(PAYROLL_SOURCES.dispatcher, 'setBaseSalary').mockRejectedValueOnce(new ApiError('PAYROLL_PERIOD_LOCKED', { status: 409 }))
    await press('Lưu mức mới')
    expect(await screen.findByText('Bảng lương đã chốt nên không thể thay đổi hoặc tính lại.')).toBeOnTheScreen()
    expect(screen.getByLabelText('Lương cứng mới (đ)').props.value).toBe('9500000')
    refused.mockRestore()
  })

  test('người chưa có trong bảng lương của kỳ: nói việc cần làm', async () => {
    await open('US-0001', shiftPayrollPeriod(current, -3))
    expect(await screen.findByText('Điều phối viên này chưa có trong bảng lương của kỳ. Hãy tính lại bảng lương.')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Chấm tăng ca và KPI' })).toBeNull()
    await press('Về bảng lương')
    expect(router.replace).toHaveBeenLastCalledWith('/company-payroll')
  })
})
