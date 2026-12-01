import { fireEvent, screen } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { DEMO_ACCOUNTS, SEED_PASSWORD } from '@/lib/mock-db'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'

import { DispatcherPayrollScreen } from './DispatcherPayrollScreen'
import * as payrollQueries from './usePayrollQueries'

const dispatcher = DEMO_ACCOUNTS.find((account) => account.role === 'dispatcher')

async function open() {
  await getMockDb().authenticate(dispatcher?.email ?? '', SEED_PASSWORD)
  await renderApp(<DispatcherPayrollScreen />, { auth: createMockAuth() })
  expect(await screen.findByRole('header', { name: 'Phiếu lương' })).toBeOnTheScreen()
}

describe('màn Phiếu lương của điều phối viên', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetNativeMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('tháng này là bản nháp: nói số còn đổi, đủ lương cứng, tăng ca, KPI; không có nút chấm của quản lý', async () => {
    await open()
    expect(await screen.findByText('Bản nháp')).toBeOnTheScreen()
    expect(screen.getByText(/số liệu có thể thay đổi trước khi quản lý chốt kỳ/)).toBeOnTheScreen()
    expect(screen.getByText('Lương cứng tháng')).toBeOnTheScreen()
    expect(screen.getAllByText(/^9\.480\.000/).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /[Cc]hấm/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /lương cứng/ })).toBeNull()
  })

  test('tháng trước đã chốt; tháng xa hơn chưa tính thì có câu của điều phối viên', async () => {
    await open()
    await screen.findByText('Bản nháp')
    await fireEvent.press(screen.getByRole('button', { name: 'Tháng trước' }))
    expect(await screen.findByText('Đã chốt')).toBeOnTheScreen()
    expect(screen.getAllByText(/^10\.720\.000/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/số liệu có thể thay đổi/)).toBeNull()
    await fireEvent.press(screen.getByRole('button', { name: 'Tháng trước' }))
    expect(await screen.findByText('Quản lý chưa tính lương điều phối cho kỳ này.')).toBeOnTheScreen()
  })

  test('đọc lỗi: câu lỗi và nút thử lại', async () => {
    const refetch = jest.fn()
    jest.spyOn(payrollQueries, 'useMyDispatcherPayroll').mockReturnValue({
      isPending: false,
      isError: true,
      isRefetching: false,
      error: new ApiError('NETWORK_ERROR'),
      refetch,
    } as unknown as ReturnType<typeof payrollQueries.useMyDispatcherPayroll>)
    await open()
    await fireEvent.press(await screen.findByRole('button', { name: 'Thử lại' }))
    expect(refetch).toHaveBeenCalled()
  })
})
