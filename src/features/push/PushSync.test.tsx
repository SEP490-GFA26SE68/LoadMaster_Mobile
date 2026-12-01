import { useQuery } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react-native'

import type { ApiClient } from '@/data/http'
import { fakeDriverBackend, type Call } from '@/test/driver-backend'
import { resetNativeMocks, router, setPushDevice, tapPush } from '@/test/native-mocks'
import { pushProject, servePush } from '@/test/push-backend'
import { clearStored, renderApp } from '@/test/render'

import { enablePush } from './push-session'
import { PushSync } from './PushSync'

/* Trong ứng dụng: đăng ký lại máy đã bật thông báo đẩy, và bấm một thông báo thì tới đúng việc. */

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
const registered = () => calls.filter(({ path }) => path === '/api/notifications/push-tokens').map(({ body }) => body)
const toBell = (open?: string) => ({ pathname: '/notifications', params: open === undefined ? {} : { open } })

/** Chuông của tài xế đang mở ở đâu đó trong app. */
const readBell = jest.fn(async () => [])
function Bell() {
  useQuery({ queryKey: ['driver', 'notifications'], queryFn: readBell })
  return null
}

pushProject()

beforeEach(() => {
  clearStored()
  resetNativeMocks()
  router.push.mockClear()
  readBell.mockClear()
  const fake = fakeDriverBackend(servePush())
  mockServer.client = fake.client
  calls = fake.calls
})

test('máy đã bật: mở app là đăng ký lại theo ngôn ngữ đang dùng', async () => {
  await enablePush('vi')
  calls.length = 0
  await renderApp(<PushSync />, { locale: 'en' })
  await waitFor(() => expect(registered()).toEqual([expect.objectContaining({ locale: 'en' })]))
})

test('máy chưa bật thì không đăng ký gì', async () => {
  setPushDevice({ granted: true })
  await renderApp(<PushSync />)
  await waitFor(() => expect(calls).toHaveLength(1))
  await act(async () => undefined)
  expect(registered()).toEqual([])
})

test('bấm thông báo khi app đang chạy: đọc lại chuông rồi mở đúng thông báo đó', async () => {
  await renderApp(
    <>
      <Bell />
      <PushSync />
    </>,
  )
  await waitFor(() => expect(readBell).toHaveBeenCalledTimes(1))
  await act(async () => tapPush({ notificationId: '91', actionType: 'LOADING_COMPLETED', tripId: '41' }))
  await waitFor(() => expect(router.push).toHaveBeenCalledWith(toBell('91')))
  await waitFor(() => expect(readBell).toHaveBeenCalledTimes(2))
})

test('bấm thông báo lúc app đang tắt: mở app xong tới đúng thông báo, một lần', async () => {
  tapPush({ notificationId: '92' }, true)
  const view = await renderApp(<PushSync />)
  await waitFor(() => expect(router.push).toHaveBeenCalledWith(toBell('92')))
  await view.unmount()
  await renderApp(<PushSync />)
  await act(async () => undefined)
  expect(router.push).toHaveBeenCalledTimes(1)
})

test('thông báo không mang mã thì mở danh sách', async () => {
  await renderApp(<PushSync />)
  await act(async () => tapPush({}))
  await waitFor(() => expect(router.push).toHaveBeenCalledWith(toBell()))
})
