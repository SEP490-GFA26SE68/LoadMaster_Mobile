import { fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'
import { TOUCH } from '@/theme/tokens'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import { fetchWarehousePayrollWorker } from './company-warehouse-payroll-api'
import { CompanyWorkerPayrollScreen } from './CompanyWorkerPayrollScreen'

const current = currentPayrollPeriod()
const previous = shiftPayrollPeriod(current, -1)
const next = shiftPayrollPeriod(current, 1)

function label(period: typeof current) {
  const { month, year } = payrollPeriodParts(period)
  return `Tháng ${month}/${year}`
}

async function open(workerId: string, period = previous) {
  await getMockDb().authenticate('quanly@loadmaster.vn', SEED_PASSWORD)
  await renderApp(<CompanyWorkerPayrollScreen workerId={workerId} period={period} />, { auth: createMockAuth() })
  expect(await screen.findByRole('header', { name: 'Phiếu lương kho' })).toBeOnTheScreen()
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }))

async function openSheet() {
  await fireEvent.press(await screen.findByRole('button', { name: 'Điều chỉnh lương cứng' }))
  return screen.findByLabelText('Lương cứng mới (đ)')
}

describe('phiếu lương một nhân viên kho do quản lý mở', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetNativeMocks()
  })

  test('kỳ đã chốt: tổng, từng khoản và các chuyến đã xếp', async () => {
    await open('US-0003')
    expect(await screen.findByText('Lê Văn Hải')).toBeOnTheScreen()
    expect(screen.getByText('Đã chốt')).toBeOnTheScreen()
    expect(screen.getAllByText(/^8\.639\.775/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/^22\.795,5/).length).toBeGreaterThan(0)
    expect(screen.getByText('Đạt chỉ tiêu')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Điều chỉnh lương cứng' })).toHaveStyle({ minHeight: TOUCH })
  })

  test('nhân viên chưa có trong bảng lương của kỳ: nói việc cần làm, không có số nào bịa ra', async () => {
    await open('US-0003', shiftPayrollPeriod(current, -3))
    expect(await screen.findByText('Nhân viên kho này chưa có trong bảng lương của kỳ. Hãy tính lại bảng lương.')).toBeOnTheScreen()
    await press('Về bảng lương')
    expect(router.replace).toHaveBeenLastCalledWith('/company-payroll')
  })

  test('đặt lương cứng riêng từ tháng sau', async () => {
    await open('US-0003')
    const field = await openSheet()
    expect(screen.getByText('Lương cứng của Lê Văn Hải')).toBeOnTheScreen()
    expect(screen.getByText(new RegExp(`^Áp dụng từ ${label(next)} cho riêng nhân viên kho này`))).toBeOnTheScreen()
    expect(field.props.value).toBe('7000000')

    await fireEvent.changeText(field, '')
    await press('Lưu mức mới')
    expect(await screen.findByText(/^Nhập số tiền không âm/)).toBeOnTheScreen()

    await fireEvent.changeText(field, '8 000 000')
    expect(await screen.findByText(/^8\.000\.000/)).toBeOnTheScreen()
    await press('Lưu mức mới')
    expect(await screen.findByText(new RegExp(`^Đã lưu lương cứng 8\\.000\\.000.* từ ${label(next)}\\.$`))).toBeOnTheScreen()
    await waitFor(() => expect(screen.queryByLabelText('Lương cứng mới (đ)')).toBeNull())
    expect(await fetchWarehousePayrollWorker(next, 'US-0003')).toMatchObject({ calculated: false, baseSalaryVnd: 8_000_000 })
    expect(await fetchWarehousePayrollWorker(previous, 'US-0003')).toMatchObject({ baseSalaryVnd: 7_000_000 })
  })

  test('bị từ chối thì tờ giữ nguyên số đang nhập kèm câu lỗi', async () => {
    await open('US-0003')
    const field = await openSheet()
    await fireEvent.changeText(field, '7500000')
    await getMockDb().authenticate('quanly@phuongnam.vn', SEED_PASSWORD)
    await press('Lưu mức mới')
    // Một câu trong tờ, một câu của lần đọc lại phiếu phía sau
    await waitFor(() => expect(screen.getAllByText('Không tìm thấy người này trong công ty của bạn.')).toHaveLength(2))
    expect(screen.getByLabelText('Lương cứng mới (đ)').props.value).toBe('7500000')
  })

  test('nút quay lại về bảng lương', async () => {
    await open('US-0011')
    await screen.findByText('Đỗ Thị Hạnh')
    router.canGoBack.mockReturnValue(true)
    await press('Quay lại')
    expect(router.back).toHaveBeenCalled()
  })
})
