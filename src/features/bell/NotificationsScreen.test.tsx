import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { tripPath } from '@/features/driver/trip-paths'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { DRIVER_EMAIL, LOADED_TRIP } from '@/test/driver-flow'
import { resetNativeMocks, router, setRouteParams } from '@/test/native-mocks'
import { clearStored, renderApp, signInAs } from '@/test/render'

import { NotificationBell } from './NotificationBell'
import { resetReadNotifications } from './notification-read'
import { NotificationsScreen } from './NotificationsScreen'

configure({ asyncUtilTimeout: 5000 })

const renderNotifications = () =>
  renderApp(
    <>
      <NotificationBell />
      <NotificationsScreen />
    </>,
    { auth: createMockAuth() },
  )

describe('thông báo của tài xế', () => {
  beforeEach(() => {
    resetMockDb()
    clearStored()
    resetReadNotifications()
    resetNativeMocks()
    router.push.mockClear()
  })

  async function cancelledTrip() {
    await getMockDb().authenticate('dieuphoi@loadmaster.vn', SEED_PASSWORD)
    await getMockDb().cancelTrip(LOADED_TRIP, 'Khách hoãn nhận hàng')
    const [event] = await getMockDb().listEvents()
    await signInAs(DRIVER_EMAIL)
    return event!.id
  }

  test('mở từ thông báo đẩy: tới thẳng chuyến của thông báo, đánh dấu đã đọc, chỉ một lần', async () => {
    setRouteParams({ open: await cancelledTrip() })
    await renderNotifications()
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(tripPath(LOADED_TRIP)))
    expect(await screen.findByRole('button', { name: 'Thông báo' })).toBeOnTheScreen()
    expect(router.push).toHaveBeenCalledTimes(1)
  })

  test('thông báo đẩy không còn trong danh sách thì ở lại màn Thông báo', async () => {
    await cancelledTrip()
    setRouteParams({ open: 'không-có' })
    await renderNotifications()
    expect(await screen.findByText('1 chưa đọc')).toBeOnTheScreen()
    expect(router.push).not.toHaveBeenCalled()
  })

  test('điều phối viên huỷ chuyến của mình: chuông báo chưa đọc, đánh dấu đã đọc, mở được chuyến', async () => {
    await getMockDb().authenticate('dieuphoi@loadmaster.vn', SEED_PASSWORD)
    await getMockDb().cancelTrip(LOADED_TRIP, 'Khách hoãn nhận hàng')
    await signInAs(DRIVER_EMAIL)
    await renderNotifications()

    expect(await screen.findByRole('button', { name: 'Thông báo, 1 chưa đọc' })).toBeOnTheScreen()
    expect(screen.getByText('1 chưa đọc')).toBeOnTheScreen()
    const row = screen.getByRole('button', { name: /^Chưa đọc, .+, Chuyến đã huỷ, Chuyến TRIP-010 · .+, Lý do: Khách hoãn nhận hàng, Đã lên xe: \d+$/ })

    await fireEvent.press(screen.getByRole('button', { name: 'Đánh dấu đã đọc' }))
    expect(await screen.findByRole('button', { name: 'Thông báo' })).toBeOnTheScreen()
    expect(screen.queryByText('1 chưa đọc')).toBeNull()
    expect(row).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: /Chuyến đã huỷ/ }))
    expect(router.push).toHaveBeenCalledWith(tripPath(LOADED_TRIP))
  })

  test('việc chính mình làm không thành thông báo', async () => {
    await signInAs(DRIVER_EMAIL)
    await getMockDb().startDelivery(LOADED_TRIP)
    await renderNotifications()

    expect(await screen.findByText('Không có thông báo nào trong 7 ngày qua.')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Thông báo' })).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Đánh dấu đã đọc' })).toBeNull()
  })
})
