import { memoryFiles } from '@/data/device-files'
import { ApiError } from '@/data/http'

import { createReadCopies } from './read-copies'

/* Bản sao lần đọc gần nhất trên máy: mất mạng thì màn vẫn có dữ liệu, kèm lúc đọc. */

function setUp() {
  const state = { user: '15' as string | null, online: true, enabled: true, now: 1_000 }
  const files = memoryFiles()
  const create = () =>
    createReadCopies({ files, userId: () => state.user, online: () => state.online, now: () => state.now, enabled: () => state.enabled })
  return { state, files, create, copies: create() }
}
const lost = () => Promise.reject(new ApiError('NETWORK_ERROR'))

test('có mạng thì đọc máy chủ; mất mạng thì trả bản đã đọc kèm lúc đọc, không gọi mạng', async () => {
  const { state, copies, create } = setUp()
  expect(await copies.through('trips', async () => ['a'])).toEqual({ value: ['a'] })
  state.now = 9_000
  state.online = false
  const read = jest.fn(lost)
  expect(await create().through('trips', read)).toEqual({ value: ['a'], savedAt: 1_000 })
  expect(read).not.toHaveBeenCalled()
})

test('tưởng có mạng mà không tới được máy chủ: trả bản sao, và trong 10 giây không thử lại từng lần đọc', async () => {
  const { state, copies } = setUp()
  await copies.through('trips', async () => ['a'])
  const read = jest.fn(lost)
  expect(await copies.through('trips', read)).toEqual({ value: ['a'], savedAt: 1_000 })
  expect(await copies.through('trips', read)).toEqual({ value: ['a'], savedAt: 1_000 })
  expect(read).toHaveBeenCalledTimes(1)
  expect(copies.reachable()).toBe(false)
  state.now += 10_000
  expect(await copies.through('trips', async () => ['b'])).toEqual({ value: ['b'] })
  expect(copies.reachable()).toBe(true)
})

test('không có bản sao thì vẫn gọi mạng và lỗi thật ra tới màn', async () => {
  const { state, copies } = setUp()
  state.online = false
  await expect(copies.through('trips', lost)).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
})

test('máy chủ đã trả lời thì lỗi của nó không bị bản sao che', async () => {
  const { copies } = setUp()
  await copies.through('stop-41', async () => ({ a: 1 }))
  await expect(copies.through('stop-41', () => Promise.reject(new ApiError('TRIP_NOT_FOUND', { status: 404 })))).rejects.toMatchObject({ code: 'TRIP_NOT_FOUND' })
})

test('máy chủ chưa có phần này thì không cất, không trả gì', async () => {
  const { state, files, copies } = setUp()
  state.enabled = false
  await copies.through('trips', async () => ['a'])
  expect(files.list('copies/15')).toEqual([])
  state.enabled = true
  await copies.through('trips', async () => ['a'])
  state.enabled = false
  await expect(copies.through('trips', lost)).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
})

test('sửa bản sao giữ nguyên lúc đọc; bỏ bớt theo tên', async () => {
  const { state, copies } = setUp()
  await copies.through('stop-41', async () => ({ a: 1 }))
  await copies.through('stop-42', async () => ({ a: 2 }))
  state.now = 5_000
  copies.patch<{ a: number }>('stop-41', (value) => ({ a: value.a + 10 }))
  copies.patch<{ a: number }>('khong-co', (value) => value)
  copies.keep((name) => name !== 'stop-42')
  state.online = false
  expect(await copies.through('stop-41', lost)).toEqual({ value: { a: 11 }, savedAt: 1_000 })
  await expect(copies.through('stop-42', lost)).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
})

test('bản sao là của từng người; đổi người giữa lúc đọc thì không cất nhầm', async () => {
  const { state, files, copies } = setUp()
  await copies.through('trips', async () => ['a'])
  state.user = '16'
  state.online = false
  await expect(copies.through('trips', lost)).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
  state.online = true
  copies.markUp()
  await copies.through('trips', async () => {
    state.user = '17'
    return ['b']
  })
  expect(files.list('copies/16')).toEqual([])
  expect(files.list('copies/17')).toEqual([])
})
