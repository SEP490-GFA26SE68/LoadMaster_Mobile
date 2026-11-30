import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { useEffect } from 'react'
import { AppState, Keyboard, Platform, type AppStateStatus } from 'react-native'

import { AppText } from '@/components/AppText'
import { resetMockDb } from '@/data/mock-db'
import { useAuth } from '@/features/auth/AuthProvider'
import { hasNativeModule } from '@/lib/native-module'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { deviceAuthPrompts, resetNativeMocks, setDeviceAuth } from '@/test/native-mocks'
import { clearStored, renderApp, signInAs } from '@/test/render'

import { setAppLock } from './app-lock-store'
import { AppLockGate } from './AppLockGate'

jest.mock('@/lib/native-module', () => ({ hasNativeModule: jest.fn(() => true) }))

const TITLE = 'Ứng dụng đang khoá'
const FAILED = 'Máy không xác nhận được bạn. Thử lại, hoặc đăng xuất rồi đăng nhập bằng mật khẩu.'
const UNAVAILABLE = 'Máy không còn khoá màn hình để xác nhận. Đăng xuất rồi đăng nhập bằng mật khẩu.'
const START = new Date('2026-11-30T08:00:00Z').getTime()

const appStates = new Set<(status: AppStateStatus) => void>()
let now = START

let updateUser: ReturnType<typeof useAuth>['updateUser']

/** Như nhóm đã đăng nhập: chỉ dựng khi phiên đã mở lại. */
function SignedIn() {
  const auth = useAuth()
  useEffect(() => {
    updateUser = auth.updateUser
  }, [auth.updateUser])
  return auth.status === 'signedIn' ? (
    <AppLockGate>
      <AppText>Chuyến của tôi</AppText>
    </AppLockGate>
  ) : null
}

const lockTitle = () => screen.queryByRole('header', { name: TITLE })
const unlockButton = () => screen.getByRole('button', { name: 'Mở khoá' })
const go = (status: AppStateStatus) => act(async () => [...appStates].forEach((listener) => listener(status)))

/** Rời app `minutes` phút rồi quay lại. */
async function awayFor(minutes: number, status: AppStateStatus = 'background') {
  await go(status)
  now += minutes * 60_000
  await go('active')
}

/** Mở app bằng phiên đã cất; `enabled` là người này đã bật khoá từ lần mở trước. */
async function open({ enabled = true } = {}) {
  const user = await signInAs(DRIVER_EMAIL)
  if (enabled) await setAppLock(user.id, true)
  ;(globalThis as { resetAppLockForTest?: () => void }).resetAppLockForTest?.()
  await renderApp(<SignedIn />)
  return user
}

/** Mở app, máy xác nhận ngay. */
async function openAndUnlock() {
  await open()
  expect(await screen.findByText('Chuyến của tôi')).toBeOnTheScreen()
}

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.mocked(hasNativeModule).mockReturnValue(true)
  now = START
  appStates.clear()
  jest.spyOn(Date, 'now').mockImplementation(() => now)
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, listener: (status: AppStateStatus) => void) => {
    appStates.add(listener)
    return { remove: () => void appStates.delete(listener) }
  }) as never)
})

afterEach(() => jest.restoreAllMocks())

describe('mở app', () => {
  test('đang bật khoá: hỏi máy một lần, nội dung không đọc được nhưng vẫn giữ nguyên bên dưới', async () => {
    setDeviceAuth('user_cancel')
    const user = await open()
    expect(await screen.findByRole('header', { name: TITLE })).toBeOnTheScreen()
    expect(screen.getByText(user.fullName)).toBeOnTheScreen()
    await waitFor(() => expect(deviceAuthPrompts()).toBe(1))
    expect(screen.queryByText('Chuyến của tôi')).toBeNull()
    expect(screen.getByText('Chuyến của tôi', { includeHiddenElements: true })).toBeTruthy()
    expect(screen.queryByText(FAILED)).toBeNull()
  })

  test('máy xác nhận được: vào thẳng', async () => {
    await openAndUnlock()
    expect(lockTitle()).toBeNull()
    expect(deviceAuthPrompts()).toBe(1)
  })

  test('bấm Mở khoá để hỏi lại sau khi bỏ dở', async () => {
    setDeviceAuth('user_cancel')
    await open()
    await screen.findByRole('header', { name: TITLE })
    await waitFor(() => expect(unlockButton()).toBeEnabled())
    setDeviceAuth('ok')
    await fireEvent.press(unlockButton())
    expect(await screen.findByText('Chuyến của tôi')).toBeOnTheScreen()
    expect(lockTitle()).toBeNull()
  })

  test('máy không xác nhận được: nói rõ và vẫn khoá; hỏi lại thì câu cũ mất', async () => {
    setDeviceAuth('lockout')
    await open()
    expect(await screen.findByText(FAILED)).toBeOnTheScreen()
    expect(lockTitle()).toBeOnTheScreen()

    setDeviceAuth('user_cancel')
    await fireEvent.press(unlockButton())
    await waitFor(() => expect(screen.queryByText(FAILED)).toBeNull())
    expect(lockTitle()).toBeOnTheScreen()
  })

  test('máy đã bỏ khoá màn hình: vẫn khoá, chỉ lối đăng xuất', async () => {
    setDeviceAuth('not_enrolled')
    await open()
    expect(await screen.findByText(UNAVAILABLE)).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeOnTheScreen()
    expect(lockTitle()).toBeOnTheScreen()
  })

  test('không bật khoá: vào thẳng, không hỏi máy', async () => {
    await open({ enabled: false })
    expect(await screen.findByText('Chuyến của tôi')).toBeOnTheScreen()
    expect(deviceAuthPrompts()).toBe(0)
  })

  test('bản cài chưa có phần native: không khoá người dùng ở ngoài', async () => {
    jest.mocked(hasNativeModule).mockReturnValue(false)
    await open()
    expect(await screen.findByText('Chuyến của tôi')).toBeOnTheScreen()
    expect(lockTitle()).toBeNull()
  })
})

describe('quay lại app', () => {
  test('rời app từ 5 phút: khoá lại và hỏi máy', async () => {
    await openAndUnlock()
    setDeviceAuth('user_cancel')
    await awayFor(5)
    expect(lockTitle()).toBeOnTheScreen()
    expect(screen.queryByText('Chuyến của tôi')).toBeNull()
    await waitFor(() => expect(deviceAuthPrompts()).toBe(2))
  })

  test('bàn phím đang mở thì đóng: chữ gõ ở màn khoá không rơi vào ô bên dưới', async () => {
    await openAndUnlock()
    const dismiss = jest.spyOn(Keyboard, 'dismiss')
    await awayFor(5)
    expect(dismiss).toHaveBeenCalled()
  })

  test('rời app dưới 5 phút: không hỏi', async () => {
    await openAndUnlock()
    await awayFor(4.9)
    expect(lockTitle()).toBeNull()
    expect(deviceAuthPrompts()).toBe(1)
  })

  test('nhiều lần rời ngắn không cộng dồn', async () => {
    await openAndUnlock()
    await awayFor(3)
    await awayFor(3)
    expect(lockTitle()).toBeNull()
  })

  test('hồ sơ đổi lúc app ở nền: vẫn tính từ lúc rời app', async () => {
    await openAndUnlock()
    setDeviceAuth('user_cancel')
    await go('background')
    now += 5 * 60_000
    await act(async () => updateUser({ fullName: 'Tên mới' }))
    await go('active')
    expect(lockTitle()).toBeOnTheScreen()
  })

  test('chỉ mất tiêu điểm (kéo thanh thông báo, hộp hỏi của máy): không khoá', async () => {
    await openAndUnlock()
    await awayFor(6, 'inactive')
    expect(lockTitle()).toBeNull()
  })

  test('không bật khoá: rời bao lâu cũng không hỏi', async () => {
    await open({ enabled: false })
    expect(await screen.findByText('Chuyến của tôi')).toBeOnTheScreen()
    await awayFor(60)
    expect(lockTitle()).toBeNull()
  })

  test('bật khoá giữa lúc dùng: không khoá ngay, rời app 5 phút thì khoá', async () => {
    const user = await open({ enabled: false })
    expect(await screen.findByText('Chuyến của tôi')).toBeOnTheScreen()
    await act(async () => void (await setAppLock(user.id, true)))
    expect(lockTitle()).toBeNull()
    setDeviceAuth('user_cancel')
    await awayFor(5)
    expect(lockTitle()).toBeOnTheScreen()
  })
})

test('Android: màn khoá là lớp phủ riêng, nút quay lại của máy không mở được', async () => {
  jest.replaceProperty(Platform, 'OS', 'android')
  setDeviceAuth('user_cancel')
  await open()
  const title = await screen.findByRole('header', { name: TITLE })
  await fireEvent(title, 'requestClose')
  expect(lockTitle()).toBeOnTheScreen()
  expect(screen.queryByText('Chuyến của tôi')).toBeNull()
})
