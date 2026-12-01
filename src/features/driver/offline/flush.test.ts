import { memoryFiles } from '@/data/device-files'
import { ApiError } from '@/data/http'

import { createDesk } from './desk'
import { createFlush } from './flush'
import type { OutboxItem } from './outbox-model'

/* Gửi hàng chờ khi có mạng lại: đúng thứ tự, mỗi việc một lần; việc bị từ chối đứng lại cùng phần sau của chuyến đó. */

const STOP = { number: 2, ref: '902' }
const ON = { deliveryProof: true, offlineReplay: true }

async function setUp() {
  const state = { user: '15' as string | null }
  const desk = createDesk({ files: memoryFiles(), userId: () => state.user, online: () => true })
  await desk.support(async () => ON)
  const add = (id: string, tripId = '41', command: OutboxItem['command'] = { kind: 'arrive' }) =>
    desk.outbox.add({ id, tripId, stop: STOP, stopName: 'Điện máy Xanh', occurredAt: '2026-12-01T03:00:00.000Z', command })
  const sent: string[] = []
  const refuse: Record<string, ApiError> = {}
  const send = jest.fn(async (item: OutboxItem) => {
    if (refuse[item.id]) throw refuse[item.id]
    sent.push(item.id)
  })
  return { state, desk, add, sent, refuse, send, flush: createFlush({ desk, send, userId: () => state.user }) }
}

test('gửi theo thứ tự làm việc rồi bỏ khỏi hàng; báo chuyến nào vừa đổi', async () => {
  const { desk, add, sent, flush } = await setUp()
  add('a')
  add('b', '42')
  add('c')
  expect(await flush()).toEqual({ changedTrips: ['41', '42'], waiting: false })
  expect(sent).toEqual(['a', 'b', 'c'])
  expect(desk.outbox.list()).toEqual([])
})

test('không có gì chờ thì không gọi', async () => {
  const { send, flush } = await setUp()
  expect(await flush()).toEqual({ changedTrips: [], waiting: false })
  expect(send).not.toHaveBeenCalled()
})

test('chưa tới được máy chủ: dừng, giữ nguyên hàng, còn chờ', async () => {
  const { desk, add, refuse, send, flush } = await setUp()
  add('a')
  add('b')
  refuse.a = new ApiError('NETWORK_ERROR')
  expect(await flush()).toEqual({ changedTrips: [], waiting: true })
  expect(send).toHaveBeenCalledTimes(1)
  expect(desk.outbox.list().map(({ id }) => id)).toEqual(['a', 'b'])
  expect(desk.copies.reachable()).toBe(false)
})

test('máy chủ từ chối: việc đó đứng lại kèm lý do, phần sau của chuyến chờ nó, chuyến khác vẫn gửi', async () => {
  const { desk, add, sent, refuse, flush } = await setUp()
  add('a')
  add('b')
  add('c', '42')
  refuse.a = new ApiError('PACKAGE_NOT_AT_STOP', { status: 400, params: { code: 'DMX-01' } })
  expect(await flush()).toEqual({ changedTrips: ['41', '42'], waiting: false })
  expect(sent).toEqual(['c'])
  expect(desk.outbox.list()).toMatchObject([{ id: 'a', error: { code: 'PACKAGE_NOT_AT_STOP', params: { code: 'DMX-01' } } }, { id: 'b' }])
  delete refuse.a
  desk.outbox.retry('a')
  expect(await flush()).toEqual({ changedTrips: ['41'], waiting: false })
  expect(sent).toEqual(['c', 'a', 'b'])
})

test('việc đã xong từ trước thì coi như đã gửi', async () => {
  const { desk, add, refuse, flush } = await setUp()
  add('a', '41', { kind: 'unload', packageId: 7001, label: 'DMX-01', method: 'CODE' })
  refuse.a = new ApiError('PACKAGE_ALREADY_UNLOADED', { status: 409 })
  expect(await flush()).toEqual({ changedTrips: ['41'], waiting: false })
  expect(desk.outbox.list()).toEqual([])
})

test('gọi hai lần cùng lúc chỉ có một lượt gửi', async () => {
  const { add, sent, flush } = await setUp()
  add('a')
  await Promise.all([flush(), flush()])
  expect(sent).toEqual(['a'])
})

test('đổi người giữa lúc gửi: dừng, việc của người kia còn nguyên', async () => {
  const { state, desk, add, send, flush } = await setUp()
  add('a')
  add('b')
  send.mockImplementationOnce(async () => {
    state.user = '16'
  })
  await flush()
  expect(send).toHaveBeenCalledTimes(1)
  state.user = '15'
  expect(desk.outbox.list().map(({ id }) => id)).toEqual(['a', 'b'])
})
