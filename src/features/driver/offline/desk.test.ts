import { memoryFiles, type DeviceFiles } from '@/data/device-files'
import { ApiError } from '@/data/http'

import type { CurrentStopDto } from '../driver-http-dto'
import { createDesk } from './desk'

/* Một việc ở điểm giao: có mạng thì gửi ngay như trước; mất mạng thì nằm lại trên máy, mang khoá chống ghi trùng và giờ làm. */

const TARGET = { tripId: '41', stop: { number: 2, ref: '902' }, stopName: 'Điện máy Xanh' }
const ARRIVE = { kind: 'arrive' } as const
const UNLOAD = { kind: 'unload', packageId: 7001, label: 'DMX-01', method: 'CODE' } as const
const STOP = { stopId: 902, stopSequence: 2, stopName: 'Điện máy Xanh', address: '', packages: [{ packageId: 7001 }] } as unknown as CurrentStopDto
const ON = { deliveryProof: true, offlineReplay: true }

async function setUp({ support = ON, files = memoryFiles() as DeviceFiles } = {}) {
  const state = { user: '15' as string | null, online: true, now: Date.parse('2026-12-01T03:00:00.000Z') }
  let next = 0
  const create = () =>
    createDesk({ files, userId: () => state.user, online: () => state.online, now: () => state.now, newId: () => `viec-${(next += 1)}` })
  const desk = create()
  await desk.support(async () => support)
  return { state, files, desk, create }
}
const lost = () => Promise.reject(new ApiError('NETWORK_ERROR'))

test('có mạng: gửi ngay, kèm khoá và giờ làm', async () => {
  const { desk } = await setUp()
  const send = jest.fn(async () => 'xong')
  expect(await desk.submit(TARGET, ARRIVE, send)).toEqual({ kind: 'sent', value: 'xong' })
  expect(send).toHaveBeenCalledWith({ 'Idempotency-Key': 'viec-1', 'X-Occurred-At': '2026-12-01T03:00:00.000Z' })
  expect(desk.outbox.list()).toEqual([])
})

test('mất mạng: giữ trên máy, không gọi mạng', async () => {
  const { state, desk } = await setUp()
  state.online = false
  const send = jest.fn(lost)
  expect(await desk.submit(TARGET, ARRIVE, send)).toEqual({ kind: 'queued' })
  expect(send).not.toHaveBeenCalled()
  expect(desk.outbox.list()).toMatchObject([{ ...TARGET, id: 'viec-1', command: ARRIVE, occurredAt: '2026-12-01T03:00:00.000Z' }])
})

test('gửi mà không tới được máy chủ: giữ lại đúng khoá vừa dùng', async () => {
  const { desk } = await setUp()
  expect(await desk.submit(TARGET, ARRIVE, lost)).toEqual({ kind: 'queued' })
  expect(desk.outbox.list()).toMatchObject([{ id: 'viec-1' }])
  expect(desk.copies.reachable()).toBe(false)
})

test('còn việc của chuyến đang chờ thì việc sau xếp sau nó; chuyến khác hay việc đã bị từ chối thì không', async () => {
  const { desk } = await setUp()
  await desk.submit(TARGET, ARRIVE, lost)
  desk.copies.markUp()
  const send = jest.fn(async () => undefined)
  expect(await desk.submit(TARGET, UNLOAD, send)).toEqual({ kind: 'queued' })
  expect(await desk.submit({ ...TARGET, tripId: '42' }, ARRIVE, send)).toMatchObject({ kind: 'sent' })
  for (const { id } of desk.outbox.list()) desk.outbox.fail(id, { code: 'STOP_NOT_ARRIVED' })
  expect(await desk.submit(TARGET, ARRIVE, send)).toMatchObject({ kind: 'sent' })
})

test('máy chủ từ chối thì lỗi ra tới màn, không giữ lại', async () => {
  const { desk } = await setUp()
  await expect(desk.submit(TARGET, ARRIVE, () => Promise.reject(new ApiError('STOP_NOT_ARRIVED', { status: 400 })))).rejects.toMatchObject({ code: 'STOP_NOT_ARRIVED' })
  expect(desk.outbox.list()).toEqual([])
})

test('máy chủ chưa nhận gửi lại: như trước, không khoá, không giữ', async () => {
  const { state, desk } = await setUp({ support: { deliveryProof: true, offlineReplay: false } })
  const send = jest.fn(async () => 'xong')
  await desk.submit(TARGET, ARRIVE, send)
  expect(send).toHaveBeenCalledWith()
  state.online = false
  await expect(desk.submit(TARGET, ARRIVE, lost)).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
  expect(desk.outbox.list()).toEqual([])
})

test('máy hết chỗ: nói chưa giữ được', async () => {
  const files = memoryFiles()
  const { state, desk } = await setUp({ files: { ...files, write: (folder, name, value) => !folder.startsWith('outbox/') && files.write(folder, name, value) } })
  state.online = false
  await expect(desk.submit(TARGET, ARRIVE, lost)).rejects.toMatchObject({ code: 'DEVICE_STORAGE_FULL' })
})

test('gửi xong thì bản sao của điểm theo kịp; hoàn tất điểm thì bỏ bản sao đó', async () => {
  const { desk } = await setUp()
  desk.copies.put('stop-41', STOP)
  await desk.submit(TARGET, UNLOAD, async () => undefined)
  expect(desk.copies.peek<CurrentStopDto>('stop-41')?.packages).toEqual([expect.objectContaining({ packageId: 7001, unloaded: true })])
  await desk.submit({ ...TARGET, stop: { number: 1, ref: '901' } }, { kind: 'complete' }, async () => undefined)
  expect(desk.copies.peek('stop-41')).toBeDefined()
  await desk.submit(TARGET, { kind: 'complete' }, async () => undefined)
  expect(desk.copies.peek('stop-41')).toBeUndefined()
})

test('nhớ máy chủ làm được gì: mở lại app lúc mất mạng vẫn giữ được việc', async () => {
  const { state, create } = await setUp()
  state.online = false
  const reopened = create()
  expect(reopened.enabled()).toBe(true)
  expect(await reopened.support(lost)).toEqual(ON)
  state.user = '16'
  expect(reopened.enabled()).toBe(false)
  await expect(reopened.support(lost)).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
})
