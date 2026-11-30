import { fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'
import { TOUCH } from '@/theme/tokens'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import { fetchDispatcherPayrollPeriod, lockDispatcherPayroll } from './company-dispatcher-payroll-api'
import { fetchDriverPayrollPeriod, setDriverPenalty } from './company-driver-payroll-api'
import { CompanyPayrollScreen } from './CompanyPayrollScreen'

const current = currentPayrollPeriod()
const previous = shiftPayrollPeriod(current, -1)

function label(period: typeof current) {
  const { month, year } = payrollPeriodParts(period)
  return `Tháng ${month}/${year}`
}

async function signIn(email = 'quanly@loadmaster.vn') {
  await getMockDb().authenticate(email, SEED_PASSWORD)
}

async function open() {
  await renderApp(<CompanyPayrollScreen />, { auth: createMockAuth() })
  expect(await screen.findByRole('header', { name: 'Bảng lương' })).toBeOnTheScreen()
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }))
const pickGroup = (name: string) => fireEvent.press(screen.getByRole('tab', { name }))

describe('màn Bảng lương của quản lý công ty — chọn nhóm', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetNativeMocks()
  })

  test('ba nhóm theo thứ tự của web, mở đầu ở Tài xế; đổi nhóm giữ tháng đang xem', async () => {
    await signIn()
    await open()
    expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual(['Tài xế', 'Điều phối', 'Kho'])
    expect(screen.getByRole('tab', { name: 'Tài xế', selected: true })).toHaveStyle({ minHeight: TOUCH })
    expect(await screen.findByRole('header', { name: 'Tài xế (4)' })).toBeOnTheScreen()

    await press('Tháng trước')
    expect(await screen.findByText(label(previous))).toBeOnTheScreen()
    for (const [group, title] of [
      ['Điều phối', /^Điều phối viên \(/],
      ['Kho', 'Nhân viên kho (2)'],
      ['Tài xế', /^Tài xế \(/],
    ] as const) {
      await pickGroup(group)
      expect(await screen.findByRole('header', { name: title })).toBeOnTheScreen()
      expect(screen.getByText(label(previous))).toBeOnTheScreen()
    }
  })

  test('lời báo của nhóm này không theo sang nhóm khác', async () => {
    await signIn()
    await open()
    await screen.findByText('Bản nháp')
    await press('Tính lại bảng lương')
    expect(await screen.findByText('Đã tính bảng lương.')).toBeOnTheScreen()
    await pickGroup('Điều phối')
    expect(await screen.findByRole('header', { name: /^Điều phối viên \(/ })).toBeOnTheScreen()
    expect(screen.queryByText('Đã tính bảng lương.')).toBeNull()
  })

  test('tháng sau không mở được nên không chốt được tháng tương lai', async () => {
    await signIn()
    await open()
    await screen.findByText('Bản nháp')
    expect(screen.getByRole('button', { name: 'Tháng sau' })).toBeDisabled()
  })

  test('nhóm Tài xế: tổng của công ty, từng tài xế kèm kg, hoa hồng và tiền phạt', async () => {
    await signIn()
    await setDriverPenalty({ driverId: 'US-0004', period: current, penaltyVnd: 300_000, note: 'Giao trễ' })
    await open()
    expect(await screen.findByText('Phạm Quốc Dũng')).toBeOnTheScreen()
    expect(screen.getByText(/^10\.142\.000/)).toBeOnTheScreen()
    expect(screen.getByText(/^4\.070.* · hoa hồng 2\.442\.000/)).toBeOnTheScreen()
    expect(screen.getByText(/^Phạt 300\.000.*: Giao trễ$/)).toBeOnTheScreen()
    // Mức lương của kỳ không dùng KPI
    expect(screen.queryByText('Chưa đạt chỉ tiêu')).toBeNull()

    await press(/Phạm Quốc Dũng/)
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/company-payroll-driver/[driverId]', params: { driverId: 'US-0004', period: current } })
    await press('Mức lương tài xế')
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/company-payroll-rates', params: { group: 'driver' } })
  })

  test('nhóm Tài xế: chốt, mở chốt và xoá đều hỏi lại bằng câu của tài xế rồi mới ghi', async () => {
    await signIn()
    await open()
    await screen.findByText('Bản nháp')
    await press('Chốt bảng lương')
    expect(await screen.findByText(/^Tài xế xem được đủ phiếu lương/)).toBeOnTheScreen()
    expect((await fetchDriverPayrollPeriod(current))?.status).toBe('DRAFT')
    await press('Chốt kỳ này')
    expect(await screen.findByText('Đã chốt bảng lương.')).toBeOnTheScreen()
    expect((await fetchDriverPayrollPeriod(current))?.status).toBe('LOCKED')

    await press('Đổi về bản nháp')
    expect(await screen.findByText(/^Tài xế chỉ còn xem được lương cứng/)).toBeOnTheScreen()
    await press('Đổi về nháp')
    expect(await screen.findByText('Đã đổi bảng lương về bản nháp.')).toBeOnTheScreen()

    await press('Xóa bản nháp')
    expect(await screen.findByText(/^Tiền phạt đã nhập trong bản nháp mất theo/)).toBeOnTheScreen()
    await press('Xóa')
    expect(await screen.findByText(`Chưa có bảng lương ${label(current)}`)).toBeOnTheScreen()
    expect(await fetchDriverPayrollPeriod(current)).toBeNull()
    await press('Tính bảng lương')
    expect(await screen.findByText('Phạm Quốc Dũng')).toBeOnTheScreen()
  })

  test('nhóm Điều phối: tổng tăng ca, KPI và từng người', async () => {
    await signIn()
    await open()
    await pickGroup('Điều phối')
    expect(await screen.findByText('Nguyễn Thanh Tùng')).toBeOnTheScreen()
    // Kỳ chỉ có một điều phối viên: tổng của kỳ và lương của người đó cùng một số
    for (const figure of [/^9\.480\.000/, /^4 ngày tăng ca · 480\.000/]) expect(screen.getAllByText(figure)).toHaveLength(2)
    expect(screen.getAllByText('Chưa đạt chỉ tiêu').length).toBeGreaterThan(0)

    await press(/Nguyễn Thanh Tùng/)
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/company-payroll-dispatcher/[dispatcherId]',
      params: { dispatcherId: 'US-0001', period: current },
    })
    await press('Mức lương điều phối')
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/company-payroll-rates', params: { group: 'dispatcher' } })
  })

  test('nhóm Điều phối: chốt tháng này nói trước tháng khác đang chốt về bản nháp', async () => {
    await signIn()
    expect((await fetchDispatcherPayrollPeriod(previous))?.status).toBe('LOCKED')
    await open()
    await pickGroup('Điều phối')
    await screen.findByText('Bản nháp')
    await press('Chốt bảng lương')
    expect(await screen.findByText(/^Công ty chỉ giữ một tháng lương điều phối đã chốt/)).toBeOnTheScreen()
    await press('Chốt kỳ này')
    expect(await screen.findByText('Đã chốt bảng lương.')).toBeOnTheScreen()
    await press('Tháng trước')
    expect(await screen.findByText(label(previous))).toBeOnTheScreen()
    expect(await screen.findByText('Bản nháp')).toBeOnTheScreen()
  })

  test('bị từ chối: tờ hỏi lại giữ nguyên kèm câu lỗi', async () => {
    await signIn()
    await open()
    await pickGroup('Điều phối')
    await screen.findByText('Bản nháp')
    await press('Xóa bản nháp')
    await screen.findByRole('button', { name: 'Xóa' })
    await lockDispatcherPayroll(current)
    await press('Xóa')
    expect(await screen.findByText('Bảng lương đã chốt nên không thể thay đổi hoặc tính lại.')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Xóa' })).toBeOnTheScreen()
  })

  test.each([
    ['Tài xế', /^Chưa có mức lương tài xế cho kỳ này/, 'Mức lương tài xế', 'driver'],
    ['Điều phối', /^Chưa có mức lương điều phối cho kỳ này/, 'Mức lương điều phối', 'dispatcher'],
  ])('công ty chưa có mức lương %s: nút chính mở màn mức lương', async (tab, notice, rates, group) => {
    await signIn('quanly@phuongnam.vn')
    await open()
    await pickGroup(tab)
    expect(await screen.findByText(notice)).toBeOnTheScreen()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Tính bảng lương' })).toBeNull())
    await press(rates)
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/company-payroll-rates', params: { group } })
  })
})
