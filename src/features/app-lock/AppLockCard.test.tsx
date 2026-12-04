import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { AppState } from 'react-native'

import { resetMockDb } from '@/data/mock-db'
import { hasNativeModule } from '@/lib/native-module'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { deviceAuthPrompts, resetNativeMocks, setDeviceAuth, setDeviceLock } from '@/test/native-mocks'
import { clearStored, failStored, renderApp, signInAs } from '@/test/render'

import { loadAppLock, setAppLock } from './app-lock-store'
import { AppLockCard } from './AppLockCard'

jest.mock('@/lib/native-module', () => ({ hasNativeModule: jest.fn(() => true) }))

const TITLE = 'Khoá ứng dụng'
const NO_DEVICE_LOCK = 'Máy chưa đặt khoá màn hình. Đặt vân tay, khuôn mặt hoặc mã PIN trong cài đặt của máy rồi bật lại.'
const FAILED = 'Máy không xác nhận được bạn. Thử lại.'

const lockSwitch = () => screen.getByRole('switch', { name: 'Mở khoá bằng vân tay, khuôn mặt hoặc mã của máy' })

/** Mở thẻ của một tài xế; `enabled` là người đó đã bật khoá từ trước. */
async function open({ enabled = false } = {}) {
  const user = await signInAs(DRIVER_EMAIL)
  if (enabled) await setAppLock(user.id, true)
  await renderApp(<AppLockCard />)
  expect(await screen.findByRole('header', { name: TITLE })).toBeOnTheScreen()
  return user
}

const ready = () => waitFor(() => expect(lockSwitch()).toBeEnabled())

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.mocked(hasNativeModule).mockReturnValue(true)
})

afterEach(() => jest.restoreAllMocks())

test('bật: máy xác nhận đúng người rồi mới bật, và nhớ cho người này', async () => {
  const user = await open()
  await ready()
  expect(lockSwitch()).not.toBeChecked()
  expect(screen.getByText('Hỏi lại khi mở ứng dụng, hoặc khi quay lại sau 5 phút.')).toBeOnTheScreen()

  await fireEvent.press(lockSwitch())
  await waitFor(() => expect(lockSwitch()).toBeChecked())
  expect(deviceAuthPrompts()).toBe(1)
  resetNativeMocks()
  expect(await loadAppLock(user.id)).toBe(true)
})

test('bỏ dở lúc máy hỏi: vẫn tắt, không có câu lỗi', async () => {
  setDeviceAuth('user_cancel')
  await open()
  await ready()
  await fireEvent.press(lockSwitch())
  await ready()
  expect(lockSwitch()).not.toBeChecked()
  expect(screen.queryByText(FAILED)).toBeNull()
})

test('máy không xác nhận được: vẫn tắt, màn nói ra; lần sau được thì câu đó mất', async () => {
  setDeviceAuth('lockout')
  await open()
  await ready()
  await fireEvent.press(lockSwitch())
  expect(await screen.findByText(FAILED)).toBeOnTheScreen()
  expect(lockSwitch()).not.toBeChecked()

  setDeviceAuth('ok')
  await fireEvent.press(lockSwitch())
  await waitFor(() => expect(lockSwitch()).toBeChecked())
  expect(screen.queryByText(FAILED)).toBeNull()
})

test('tắt cũng phải xác nhận: người khác cầm máy đang mở không tắt được', async () => {
  const user = await open({ enabled: true })
  await ready()
  expect(lockSwitch()).toBeChecked()

  setDeviceAuth('user_cancel')
  await fireEvent.press(lockSwitch())
  await ready()
  expect(lockSwitch()).toBeChecked()

  setDeviceAuth('ok')
  await fireEvent.press(lockSwitch())
  await waitFor(() => expect(lockSwitch()).not.toBeChecked())
  expect(await loadAppLock(user.id)).toBe(false)
})

test('máy chưa đặt khoá màn hình: không bật được, màn nói vì sao; đặt xong quay lại app thì bật được', async () => {
  const listeners = new Set<(state: 'active' | 'background') => void>()
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, listener: (state: 'active' | 'background') => void) => {
    listeners.add(listener)
    return { remove: () => void listeners.delete(listener) }
  }) as never)
  setDeviceLock(0)
  await open()
  expect(await screen.findByText(NO_DEVICE_LOCK)).toBeOnTheScreen()
  expect(lockSwitch()).toBeDisabled()

  setDeviceLock(1)
  await act(async () => listeners.forEach((listener) => listener('active')))
  await ready()
  expect(screen.queryByText(NO_DEVICE_LOCK)).toBeNull()
})

test('lúc hỏi thì máy vừa bỏ khoá màn hình: vẫn tắt, màn nói phải đặt khoá màn hình', async () => {
  setDeviceAuth('not_enrolled')
  await open()
  await ready()
  await fireEvent.press(lockSwitch())
  expect(await screen.findByText(NO_DEVICE_LOCK)).toBeOnTheScreen()
  expect(lockSwitch()).not.toBeChecked()
})

test('đang bật mà máy đã bỏ khoá màn hình: tắt được, không hỏi máy', async () => {
  setDeviceLock(0)
  const user = await open({ enabled: true })
  await ready()
  await fireEvent.press(lockSwitch())
  await waitFor(() => expect(lockSwitch()).not.toBeChecked())
  expect(deviceAuthPrompts()).toBe(0)
  expect(await loadAppLock(user.id)).toBe(false)
})

test('kho khoá của máy không ghi được: vẫn tắt, màn nói ra', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  await open()
  await ready()
  failStored('write')
  await fireEvent.press(lockSwitch())
  expect(await screen.findByText('Máy không lưu được lựa chọn này. Thử lại.')).toBeOnTheScreen()
  expect(lockSwitch()).not.toBeChecked()
})

test('bản cài chưa có phần hỏi vân tay: không có thẻ', async () => {
  jest.mocked(hasNativeModule).mockReturnValue(false)
  await signInAs(DRIVER_EMAIL)
  await renderApp(<AppLockCard />)
  await act(async () => undefined)
  expect(screen.queryByRole('header', { name: TITLE })).toBeNull()
})

test('tiếng Anh', async () => {
  await signInAs(DRIVER_EMAIL)
  await renderApp(<AppLockCard />, { locale: 'en' })
  expect(await screen.findByRole('header', { name: 'App lock' })).toBeOnTheScreen()
})
