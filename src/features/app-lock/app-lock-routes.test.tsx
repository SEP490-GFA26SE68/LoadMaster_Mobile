import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'

import { resetMockDb } from '@/data/mock-db'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { deviceAuthPrompts, resetNativeMocks, setDeviceAuth } from '@/test/native-mocks'
import { clearStored, signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { setAppLock } from './app-lock-store'

// Đi qua router thật và các route của `src/app`: màn khoá phủ cả nhóm đã đăng nhập ở `app/(app)/_layout.tsx`.
jest.unmock('expo-router')

const TITLE = 'Ứng dụng đang khoá'
const TRIPS = 'Chuyến của tôi'

/** Bật khoá cho người này, như đã bật từ lần mở app trước. */
async function lockFor(userId: string) {
  await setAppLock(userId, true)
  ;(globalThis as { resetAppLockForTest?: () => void }).resetAppLockForTest?.()
}

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

afterEach(async () => {
  await cleanup()
  jest.useRealTimers()
})

test('mở app bằng phiên đã cất: màn khoá phủ màn chính, mở khoá xong là đúng màn đó', async () => {
  const user = await signInAs(DRIVER_EMAIL)
  await lockFor(user.id)
  setDeviceAuth('user_cancel')
  await renderRouter('src/app', { initialUrl: '/trips' })

  expect(await screen.findByRole('header', { name: TITLE })).toBeOnTheScreen()
  await waitFor(() => expect(deviceAuthPrompts()).toBe(1))
  expect(screen.queryByRole('header', { name: TRIPS })).toBeNull()

  setDeviceAuth('ok')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Mở khoá' })).toBeEnabled())
  await fireEvent.press(screen.getByRole('button', { name: 'Mở khoá' }))
  expect(await screen.findByRole('header', { name: TRIPS })).toBeOnTheScreen()
  expect(screen.queryByRole('header', { name: TITLE })).toBeNull()
})

test('đăng xuất ở màn khoá: về màn đăng nhập; đăng nhập bằng mật khẩu thì không hỏi máy nữa', async () => {
  const user = await signInAs(DRIVER_EMAIL)
  await lockFor(user.id)
  setDeviceAuth('lockout')
  await renderRouter('src/app', { initialUrl: '/trips' })
  expect(await screen.findByRole('header', { name: TITLE })).toBeOnTheScreen()

  await fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }))
  expect(await screen.findByRole('button', { name: 'Đăng nhập' })).toBeOnTheScreen()
  expect(screen.queryByRole('header', { name: TITLE })).toBeNull()
  const asked = deviceAuthPrompts()

  await fireEvent.changeText(screen.getByLabelText('Email'), DRIVER_EMAIL)
  await fireEvent.changeText(screen.getByLabelText('Mật khẩu'), SEED_PASSWORD)
  await fireEvent.press(screen.getByRole('button', { name: 'Đăng nhập' }))
  expect(await screen.findByRole('header', { name: TRIPS })).toBeOnTheScreen()
  expect(screen.queryByRole('header', { name: TITLE })).toBeNull()
  expect(deviceAuthPrompts()).toBe(asked)
})

test('khoá là của từng người: người khác trên cùng máy không bị hỏi', async () => {
  const driver = await signInAs(DRIVER_EMAIL)
  await lockFor(driver.id)
  await signInAs(WAREHOUSE_EMAIL)
  await renderRouter('src/app', { initialUrl: '/warehouse' })
  expect(await screen.findByRole('header', { name: 'Chuyến cần xếp' })).toBeOnTheScreen()
  expect(screen.queryByRole('header', { name: TITLE })).toBeNull()
  expect(deviceAuthPrompts()).toBe(0)
})
