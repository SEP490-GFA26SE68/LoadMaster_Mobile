import { memoryFiles, type DeviceFiles } from '@/data/device-files'

import { createOutbox, type OutboxEntry } from './outbox'

/* Hàng việc chờ gửi: mỗi người một hàng, nằm trên máy, theo đúng thứ tự tài xế đã làm. */

const entry = (id: string, tripId = '41'): OutboxEntry => ({
  id,
  occurredAt: '2026-12-01T03:00:00.000Z',
  tripId,
  stop: { number: 2, ref: '902' },
  stopName: 'Điện máy Xanh',
  command: { kind: 'arrive' },
})

function setUp(files: DeviceFiles = memoryFiles()) {
  const user = { id: '15' as string | null }
  return { files, user, outbox: createOutbox({ files, userId: () => user.id }) }
}

test('giữ đúng thứ tự làm, kể cả sau khi mở lại app', () => {
  const { files, outbox } = setUp()
  expect(outbox.add(entry('viec-a'))).toBe(true)
  expect(outbox.add(entry('viec-b'))).toBe(true)
  expect(outbox.list().map(({ id, seq }) => [id, seq])).toEqual([['viec-a', 1], ['viec-b', 2]])

  const reopened = createOutbox({ files, userId: () => '15' })
  expect(reopened.list()).toEqual(outbox.list())
  reopened.add(entry('viec-c'))
  expect(reopened.list().map((item) => item.seq)).toEqual([1, 2, 3])
})

test('danh sách đứng yên khi không có gì đổi, và báo người nghe khi đổi', () => {
  const { outbox } = setUp()
  const heard = jest.fn()
  const stop = outbox.subscribe(heard)
  expect(outbox.list()).toBe(outbox.list())
  outbox.add(entry('viec-a'))
  expect(heard).toHaveBeenCalledTimes(1)
  const before = outbox.list()
  outbox.drop('khong-co')
  expect(outbox.list()).toBe(before)
  expect(heard).toHaveBeenCalledTimes(1)
  stop()
  outbox.drop('viec-a')
  expect(heard).toHaveBeenCalledTimes(1)
  expect(outbox.list()).toEqual([])
})

test('việc bị từ chối mang lỗi trên máy; gửi lại thì bỏ lỗi, vẫn giữ chỗ', () => {
  const { files, outbox } = setUp()
  outbox.add(entry('viec-a'))
  outbox.add(entry('viec-b'))
  outbox.fail('viec-a', { code: 'STOP_NOT_ARRIVED', params: { name: 'Điểm 2' } })
  const reopened = createOutbox({ files, userId: () => '15' })
  expect(reopened.list()[0]).toMatchObject({ id: 'viec-a', error: { code: 'STOP_NOT_ARRIVED', params: { name: 'Điểm 2' } } })
  reopened.retry('viec-a')
  expect(reopened.list().map(({ id, error }) => [id, error])).toEqual([['viec-a', undefined], ['viec-b', undefined]])
  expect(createOutbox({ files, userId: () => '15' }).list()[0]).not.toHaveProperty('error')
})

test('mỗi người một hàng; chưa đăng nhập thì không có hàng', () => {
  const { user, outbox } = setUp()
  outbox.add(entry('viec-a'))
  user.id = '16'
  expect(outbox.list()).toEqual([])
  outbox.add(entry('viec-b'))
  user.id = '15'
  expect(outbox.list().map((item) => item.id)).toEqual(['viec-a'])
  user.id = null
  expect(outbox.list()).toEqual([])
  expect(outbox.add(entry('viec-c'))).toBe(false)
})

test('máy không ghi được: không nhận việc', () => {
  const files = memoryFiles()
  const { outbox } = setUp({ ...files, write: () => false })
  expect(outbox.add(entry('viec-a'))).toBe(false)
  expect(outbox.list()).toEqual([])
})

test('tệp hỏng bị bỏ qua, việc khác vẫn còn', () => {
  const { files, outbox } = setUp()
  files.write('outbox/15', '00000001-hong', { id: 'hong' })
  outbox.add(entry('viec-a'))
  expect(outbox.list().map((item) => item.id)).toEqual(['viec-a'])
})
