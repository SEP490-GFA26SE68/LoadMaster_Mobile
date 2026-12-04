import { act, renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { enablePush } from '@/features/push/push-session'
import { I18nProvider } from '@/lib/i18n'
import { resetNativeMocks } from '@/test/native-mocks'
import { pushProject } from '@/test/push-backend'
import { clearStored } from '@/test/render'

import type { AuthAdapter } from './auth-adapter'
import { AuthProvider, useAuth } from './AuthProvider'

/* Thứ tự của một lần đăng xuất: máy phải bỏ thông báo đẩy trước khi phiên đóng. */

const mockOrder: string[] = []
let mockRevoke: () => Promise<void> = async () => undefined

jest.mock('@/features/push/push-api', () => ({
  fetchPushEnabled: async () => true,
  registerPushToken: async () => undefined,
  revokePushToken: () => {
    mockOrder.push('revoke')
    return mockRevoke()
  },
}))

const adapter: AuthAdapter = {
  signIn: async () => ({
    user: { id: '15', fullName: 'Trần Văn Bình', email: 'binh@longbinh.vn', phone: '', role: 'driver', status: 'active', lastActiveAt: null },
    saved: 'phiên',
  }),
  restore: async () => null,
  signOut: async () => {
    mockOrder.push('signOut')
  },
  accessToken: async () => null,
  renewAccessToken: async () => null,
  backendUserId: () => null,
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    <I18nProvider initialLocale="vi">
      <AuthProvider adapter={adapter}>{children}</AuthProvider>
    </I18nProvider>
  </QueryClientProvider>
)

async function signedIn() {
  const { result } = await renderHook(() => useAuth(), { wrapper })
  await waitFor(() => expect(result.current.status).toBe('signedOut'))
  await act(() => result.current.signIn('binh@longbinh.vn', 'mật khẩu'))
  return result
}

pushProject()

beforeEach(() => {
  clearStored()
  resetNativeMocks()
  mockOrder.length = 0
  mockRevoke = async () => undefined
})

test('máy đang nhận thông báo đẩy: bỏ máy trước, đóng phiên sau', async () => {
  const auth = await signedIn()
  expect(await enablePush('vi')).toBe('ok')
  await act(() => auth.current.signOut())
  expect(mockOrder).toEqual(['revoke', 'signOut'])
  expect(auth.current.status).toBe('signedOut')
})

test('không bỏ được máy ở máy chủ thì vẫn đăng xuất', async () => {
  mockRevoke = () => Promise.reject(new Error('NETWORK_ERROR'))
  const auth = await signedIn()
  await enablePush('vi')
  await act(() => auth.current.signOut())
  expect(auth.current.status).toBe('signedOut')
})

test('máy chưa bật thông báo đẩy thì đăng xuất như thường', async () => {
  const auth = await signedIn()
  await act(() => auth.current.signOut())
  expect(mockOrder).toEqual(['signOut'])
})
