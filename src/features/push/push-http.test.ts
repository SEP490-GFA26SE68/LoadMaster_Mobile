import { fail, failure, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpPushApi } from './push-http'

const TOKEN = 'ExponentPushToken[abcdefghij0123456789]'

function source(routes: Routes) {
  const { client, calls } = fakeDriverBackend(routes)
  return { push: httpPushApi({ client: () => client }), calls }
}

test('máy chủ nói có gửi thông báo đẩy hay không', async () => {
  expect(await source({ 'GET /api/notifications/push': () => ok({ enabled: true }) }).push.fetchEnabled()).toBe(true)
  expect(await source({ 'GET /api/notifications/push': () => ok({ enabled: false }) }).push.fetchEnabled()).toBe(false)
})

test('máy chủ cũ chưa có phần này thì là không; lỗi khác vẫn là lỗi', async () => {
  expect(await source({}).push.fetchEnabled()).toBe(false)
  const broken = source({ 'GET /api/notifications/push': () => fail(500) })
  expect((await failure(() => broken.push.fetchEnabled())).code).toBe('SERVER_ERROR')
})

test('đăng ký máy này kèm hệ điều hành và ngôn ngữ', async () => {
  const { push, calls } = source({ 'POST /api/notifications/push-tokens': () => ok(null) })
  await push.register(TOKEN, 'en')
  expect(calls[0]).toMatchObject({ body: { token: TOKEN, platform: 'IOS', locale: 'en' } })
})

test('bỏ máy này', async () => {
  const { push, calls } = source({ 'POST /api/notifications/push-tokens/revoke': () => ok(null) })
  await push.revoke(TOKEN)
  expect(calls[0]).toMatchObject({ body: { token: TOKEN } })
})
