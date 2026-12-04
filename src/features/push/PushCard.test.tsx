import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Linking } from 'react-native'

import type { ApiClient } from '@/data/http'
import { fail, fakeDriverBackend, ok, type Call, type Routes } from '@/test/driver-backend'
import { resetNativeMocks, setPushDevice } from '@/test/native-mocks'
import { pushProject, servePush } from '@/test/push-backend'
import { clearStored, renderApp } from '@/test/render'

import { PushCard } from './PushCard'

/* Mục "Thông báo đẩy" của Cài đặt, trên máy chủ giả. */

const mockServer: { client: ApiClient | undefined } = { client: undefined }

jest.mock('@/data/config', () => {
  const actual = jest.requireActual<typeof import('@/data/config')>('@/data/config')
  return { ...actual, dataConfig: { ...actual.dataConfig, sources: { ...actual.dataConfig.sources, push: 'http' } } }
})
jest.mock('./push-http', () => {
  const actual = jest.requireActual<typeof import('./push-http')>('./push-http')
  return { httpPushApi: () => actual.httpPushApi({ client: () => mockServer.client! }) }
})

let calls: Call[] = []

function serve(extra: Routes = {}) {
  const fake = fakeDriverBackend(servePush(extra))
  mockServer.client = fake.client
  calls = fake.calls
}

const toggle = () => screen.findByRole('switch', { name: 'Nhận thông báo khi app đang đóng' })
const posts = () => calls.filter(({ method }) => method === 'POST').map(({ path }) => path.split('/').at(-1))

pushProject()

beforeEach(() => {
  clearStored()
  resetNativeMocks()
  serve()
})

test('mặc định tắt; bật thì đăng ký máy này, tắt thì bỏ', async () => {
  await renderApp(<PushCard />)
  const row = await toggle()
  expect(row).not.toBeChecked()
  expect(posts()).toEqual([])

  await fireEvent.press(row)
  await waitFor(async () => expect(await toggle()).toBeChecked())
  expect(posts()).toEqual(['push-tokens'])

  await fireEvent.press(await toggle())
  await waitFor(async () => expect(await toggle()).not.toBeChecked())
  await waitFor(() => expect(posts()).toEqual(['push-tokens', 'revoke']))
})

test('máy từ chối quyền: nói lý do, mở được cài đặt của máy, công tắc vẫn tắt', async () => {
  setPushDevice({ allows: false })
  const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined)
  await renderApp(<PushCard />)
  await fireEvent.press(await toggle())
  expect(await screen.findByText(/^Máy chưa cho app gửi thông báo/)).toBeOnTheScreen()
  expect(await toggle()).not.toBeChecked()
  await fireEvent.press(screen.getByRole('button', { name: 'Mở cài đặt của máy' }))
  expect(open).toHaveBeenCalledTimes(1)
})

test('không lấy được token, hoặc máy chủ không ghi được: báo ngay ở mục này', async () => {
  setPushDevice({ token: null })
  const view = await renderApp(<PushCard />)
  await fireEvent.press(await toggle())
  expect(await screen.findByText(/^Máy này chưa nhận được thông báo đẩy/)).toBeOnTheScreen()
  await view.unmount()

  setPushDevice({ token: 'ExponentPushToken[abcdefghij0123456789]' })
  serve({ 'POST /api/notifications/push-tokens': () => fail(503, 'PUSH_UNAVAILABLE') })
  await renderApp(<PushCard />)
  await fireEvent.press(await toggle())
  expect(await screen.findByText(/^Máy chủ chưa ghi được máy này/)).toBeOnTheScreen()
})

test('máy chủ chưa gửi thông báo đẩy thì không có mục này', async () => {
  serve({ 'GET /api/notifications/push': () => ok({ enabled: false }) })
  await renderApp(<PushCard />)
  await waitFor(() => expect(calls).toHaveLength(1))
  expect(screen.queryByRole('switch')).toBeNull()
})

test('bằng tiếng Anh', async () => {
  await renderApp(<PushCard />, { locale: 'en' })
  expect(await screen.findByRole('switch', { name: 'Notify me when the app is closed' })).toBeOnTheScreen()
})
