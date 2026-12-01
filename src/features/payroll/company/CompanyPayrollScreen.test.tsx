import { fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'
import { TOUCH } from '@/theme/tokens'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod } from '../payroll-period'
import { CompanyPayrollScreen } from './CompanyPayrollScreen'
import { deleteWarehousePayrollDraft } from './company-warehouse-payroll-api'

const current = currentPayrollPeriod()

function label(period: typeof current) {
  const { month, year } = payrollPeriodParts(period)
  return `Tháng ${month}/${year}`
}

async function open(email = 'quanly@loadmaster.vn') {
  await getMockDb().authenticate(email, SEED_PASSWORD)
  await renderApp(<CompanyPayrollScreen />, { auth: createMockAuth() })
  expect(await screen.findByRole('header', { name: 'Bảng lương' })).toBeOnTheScreen()
}

async function openWarehouse(email?: string) {
  await open(email)
  await fireEvent.press(screen.getByRole('tab', { name: 'Kho' }))
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const press = (name: string | RegExp) => fireEvent.press(button(name))

async function openMonth(offset: number) {
  for (let step = 0; step < -offset; step += 1) await press('Tháng trước')
  await screen.findByText(label(shiftPayrollPeriod(current, offset)))
}

describe('màn Bảng lương của quản lý công ty — nhóm Kho', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetNativeMocks()
  })

  test('tháng này là bản nháp: tổng của công ty, từng nhân viên, nút chốt là nút chính', async () => {
    await openWarehouse()
    expect(await screen.findByText('Bản nháp')).toBeOnTheScreen()
    expect(screen.getByText(/^14\.343\.775/)).toBeOnTheScreen()
    expect(screen.getByText('151')).toBeOnTheScreen()
    expect(screen.getByText(/^6\.875,5/)).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Nhân viên kho (2)' })).toBeOnTheScreen()
    expect(screen.getByText('Lê Văn Hải')).toBeOnTheScreen()
    expect(screen.getByText(/^7\.257\.775/)).toBeOnTheScreen()
    expect(screen.getByText(/^38 kiện · 1\.720/)).toBeOnTheScreen()
    for (const name of ['Chốt bảng lương', 'Tính lại bảng lương', 'Xóa bản nháp', 'Mức lương nhân viên kho']) {
      expect(button(name)).toHaveStyle({ minHeight: TOUCH })
    }
    expect(screen.queryByRole('button', { name: 'Đổi về bản nháp' })).toBeNull()
  })

  test('chốt kỳ hỏi lại rồi mới ghi; chốt xong chỉ còn đổi về bản nháp', async () => {
    await openWarehouse()
    await screen.findByText('Bản nháp')
    await press('Chốt bảng lương')
    expect(await screen.findByText(`Chốt bảng lương kỳ ${label(current)}?`)).toBeOnTheScreen()
    await press('Quay lại')
    expect(screen.getByText('Bản nháp')).toBeOnTheScreen()

    await press('Chốt bảng lương')
    await fireEvent.press(await screen.findByRole('button', { name: 'Chốt kỳ này' }))
    expect(await screen.findByText('Đã chốt bảng lương.')).toBeOnTheScreen()
    expect(await screen.findByText('Đã chốt')).toBeOnTheScreen()
    expect(button('Đổi về bản nháp')).toBeOnTheScreen()
    for (const name of ['Chốt bảng lương', 'Tính lại bảng lương', 'Xóa bản nháp']) expect(screen.queryByRole('button', { name })).toBeNull()
  })

  test('kỳ đã chốt đổi về bản nháp sau khi hỏi lại', async () => {
    await openWarehouse()
    await screen.findByText('Bản nháp')
    await openMonth(-1)
    expect(await screen.findByText('Đã chốt')).toBeOnTheScreen()
    expect(screen.getByText('Đạt chỉ tiêu')).toBeOnTheScreen()
    await press('Đổi về bản nháp')
    await fireEvent.press(await screen.findByRole('button', { name: 'Đổi về nháp' }))
    expect(await screen.findByText('Đã đổi bảng lương về bản nháp.')).toBeOnTheScreen()
    expect(await screen.findByText('Bản nháp')).toBeOnTheScreen()
  })

  test('kỳ chưa tính: tính bảng lương ra bản nháp, đổi tháng thì lời báo cũ biến mất', async () => {
    await openWarehouse()
    await screen.findByText('Bản nháp')
    await openMonth(-3)
    expect(await screen.findByText(`Chưa có bảng lương ${label(shiftPayrollPeriod(current, -3))}`)).toBeOnTheScreen()
    await press('Tính bảng lương')
    expect(await screen.findByText('Đã tính bảng lương.')).toBeOnTheScreen()
    expect(await screen.findByText('Bản nháp')).toBeOnTheScreen()
    await press('Tháng sau')
    expect(await screen.findByText('Đã chốt')).toBeOnTheScreen()
    expect(screen.queryByText('Đã tính bảng lương.')).toBeNull()
  })

  test('xoá bản nháp sau khi hỏi lại thì kỳ về chưa có bảng lương', async () => {
    await openWarehouse()
    await screen.findByText('Bản nháp')
    await press('Xóa bản nháp')
    expect(await screen.findByText(`Xóa bảng lương nháp kỳ ${label(current)}?`)).toBeOnTheScreen()
    await press('Xóa')
    expect(await screen.findByText('Đã xóa bảng lương nháp.')).toBeOnTheScreen()
    expect(await screen.findByText(`Chưa có bảng lương ${label(current)}`)).toBeOnTheScreen()
  })

  test('máy chủ từ chối: tờ hỏi lại giữ nguyên kèm câu lỗi', async () => {
    await openWarehouse()
    await screen.findByText('Bản nháp')
    await press('Chốt bảng lương')
    await screen.findByRole('button', { name: 'Chốt kỳ này' })
    await deleteWarehousePayrollDraft(current)
    await press('Chốt kỳ này')
    expect(await screen.findByText('Không tìm thấy kỳ lương này.')).toBeOnTheScreen()
    expect(button('Chốt kỳ này')).toBeOnTheScreen()
    expect(screen.queryByText('Đã chốt bảng lương.')).toBeNull()
  })

  test('bấm một nhân viên mở phiếu lương của người đó ở đúng kỳ; nút mức lương mở màn mức lương', async () => {
    await openWarehouse()
    await screen.findByText('Bản nháp')
    await press(/Đỗ Thị Hạnh/)
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/company-payroll-worker/[workerId]', params: { workerId: 'US-0011', period: current } })
    await press('Mức lương nhân viên kho')
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/company-payroll-rates', params: { group: 'warehouse' } })
  })

  test('công ty chưa có mức lương: không mời tính, nút chính mở màn mức lương', async () => {
    await openWarehouse('quanly@phuongnam.vn')
    expect(await screen.findByText(/^Chưa có mức lương nhân viên kho cho kỳ này/)).toBeOnTheScreen()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Tính bảng lương' })).toBeNull())
    await press('Mức lương nhân viên kho')
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/company-payroll-rates', params: { group: 'warehouse' } })
  })
})
