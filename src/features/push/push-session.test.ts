import type { ApiClient } from '@/data/http'
import { readStored } from '@/lib/storage'
import { fail, fakeDriverBackend, ok, type Call, type Routes } from '@/test/driver-backend'
import { expoNotifications, resetNativeMocks, setPushDevice } from '@/test/native-mocks'
import { pushProject, servePush } from '@/test/push-backend'
import { clearStored } from '@/test/render'

import { disablePush, enablePush, leavePush, syncPush } from './push-session'

/* Đăng ký, bỏ đăng ký của máy này trên máy chủ giả; gói thông báo của máy là bản giả. */

const mockServer: { client: ApiClient | undefined } = { client: undefined }

jest.mock('@/data/config', () => {
  const actual = jest.requireActual<typeof import('@/data/config')>('@/data/config')
  return { ...actual, dataConfig: { ...actual.dataConfig, sources: { ...actual.dataConfig.sources, push: 'http' } } }
})
jest.mock('./push-http', () => {
  const actual = jest.requireActual<typeof import('./push-http')>('./push-http')
  return { httpPushApi: () => actual.httpPushApi({ client: () => mockServer.client! }) }
})

const TOKEN = 'ExponentPushToken[abcdefghij0123456789]'
const REGISTER = '/api/notifications/push-tokens'
const REVOKE = '/api/notifications/push-tokens/revoke'

let calls: Call[] = []
/** Lệnh app đã gọi, ghi ngay lúc gọi (`calls` chỉ có khi lệnh đã tới máy chủ). */
let sent: string[] = []

function serve(extra: Routes = {}) {
  const fake = fakeDriverBackend(servePush(extra))
  const { client } = fake
  mockServer.client = {
    ...client,
    post: ((path: string, options: never) => {
      sent.push(path)
      return client.post(path, options)
    }) as ApiClient['post'],
  }
  calls = fake.calls
  sent = []
}

const paths = () => calls.map(({ path }) => path)
const stored = async () => {
  const read = await readStored('pushToken')
  return read.ok ? read.value : undefined
}

pushProject()

beforeEach(() => {
  clearStored()
  resetNativeMocks()
  serve()
})

test('bật: hỏi quyền, lấy token, đăng ký với máy chủ và nhớ token', async () => {
  expect(await enablePush('vi')).toBe('ok')
  expect(expoNotifications.requestPermissionsAsync).toHaveBeenCalledTimes(1)
  expect(calls[0]).toMatchObject({ path: REGISTER, body: { token: TOKEN, locale: 'vi' } })
  expect(await stored()).toBe(TOKEN)
})

test('người dùng từ chối quyền: không gọi máy chủ', async () => {
  setPushDevice({ allows: false })
  expect(await enablePush('vi')).toBe('denied')
  expect(paths()).toEqual([])
})

test('máy không lấy được token, hoặc máy chủ từ chối: nói đúng lý do', async () => {
  setPushDevice({ token: null })
  expect(await enablePush('vi')).toBe('unavailable')
  setPushDevice({ token: TOKEN })
  serve({ [`POST ${REGISTER}`]: () => fail(503, 'PUSH_UNAVAILABLE') })
  expect(await enablePush('vi')).toBe('failed')
  expect(await stored()).toBeNull()
})

test('mở app sau khi đã bật: đăng ký lại mà không hỏi quyền', async () => {
  setPushDevice({ granted: true })
  expect(await syncPush('en')).toBe('ok')
  expect(calls[0]).toMatchObject({ body: { locale: 'en' } })
  expect(expoNotifications.requestPermissionsAsync).not.toHaveBeenCalled()

  setPushDevice({ granted: false })
  expect(await syncPush('en')).toBe('denied')
  expect(expoNotifications.requestPermissionsAsync).not.toHaveBeenCalled()
})

test('đăng xuất: bỏ máy này ngay trong phần đồng bộ, khi phiên còn mở', async () => {
  await enablePush('vi')
  const leaving = leavePush()
  expect(sent).toContain(REVOKE)
  await leaving
  expect(await stored()).toBeNull()
  expect(expoNotifications.unregisterForNotificationsAsync).not.toHaveBeenCalled()
})

test('chưa đăng ký máy nào thì đăng xuất không gọi gì', async () => {
  await leavePush()
  expect(paths()).toEqual([])
  expect(expoNotifications.unregisterForNotificationsAsync).not.toHaveBeenCalled()
})

test('không báo được máy chủ: máy tự thôi nhận thông báo', async () => {
  await enablePush('vi')
  serve({ [`POST ${REVOKE}`]: () => fail(500) })
  await leavePush()
  expect(expoNotifications.unregisterForNotificationsAsync).toHaveBeenCalledTimes(1)
  expect(await stored()).toBeNull()
})

test('đăng xuất lúc đang đăng ký dở: máy thôi nhận thông báo, lượt đăng ký dở không ghi lại token', async () => {
  let answer: (() => void) | undefined
  serve({ [`POST ${REGISTER}`]: () => ok(null) })
  const real = mockServer.client!
  mockServer.client = {
    ...real,
    post: (async (path: string, options: never) => {
      if (path === REGISTER) await new Promise<void>((resolve) => (answer = resolve))
      return real.post(path, options)
    }) as ApiClient['post'],
  }
  const registering = enablePush('vi')
  while (answer === undefined) await new Promise((resolve) => setTimeout(resolve, 1))
  await leavePush()
  answer()
  await registering
  expect(expoNotifications.unregisterForNotificationsAsync).toHaveBeenCalledTimes(1)
  expect(await stored()).toBeNull()
})

test('mở lại app rồi đăng xuất: vẫn bỏ được máy đã đăng ký từ lần trước', async () => {
  setPushDevice({ granted: true })
  await enablePush('vi')
  ;(globalThis as { resetPushForTest?: () => void }).resetPushForTest?.()
  setPushDevice({ granted: false })
  await syncPush('vi')
  const leaving = leavePush()
  expect(sent.at(-1)).toBe(REVOKE)
  await leaving
  expect(await stored()).toBeNull()
})

test('tắt trong Cài đặt: bỏ máy này ở máy chủ', async () => {
  await enablePush('vi')
  await disablePush()
  expect(paths().at(-1)).toBe(REVOKE)
  expect(await stored()).toBeNull()
})
