import { STOP } from '@/test/driver-backend'

import { completing, overlaid, type OutboxItem, type StopCommand } from './outbox-model'

/* Việc chờ gửi áp lên điểm giao máy chủ trả lần cuối: màn thấy đúng điều tài xế vừa làm khi không có mạng. */

const AT = '2026-10-16T03:00:00.000Z'

function item(command: StopCommand, extra: Partial<OutboxItem> = {}): OutboxItem {
  return { id: 'khoa-00000001', seq: 1, occurredAt: AT, tripId: '41', stop: { number: 2, ref: '902' }, stopName: 'Biên Hoà', command, ...extra }
}

const unload: StopCommand = { kind: 'unload', packageId: 7001, label: 'DMX-01', method: 'QR' }

test('chưa có việc nào: điểm giữ nguyên', () => {
  expect(overlaid(STOP, [])).toEqual({ dto: STOP, queued: new Set() })
})

test('"Đã đến" chờ gửi: giờ đến là lúc bấm; máy chủ đã có giờ đến thì giữ giờ của máy chủ', () => {
  expect(overlaid({ ...STOP, actualArrival: null }, [item({ kind: 'arrive' })]).dto.actualArrival).toBe(AT)
  expect(overlaid(STOP, [item({ kind: 'arrive' })]).dto.actualArrival).toBe(STOP.actualArrival)
})

test('dỡ, xác nhận tay và sự cố chờ gửi hiện ngay trên kiện của nó', () => {
  const { dto, queued } = overlaid(STOP, [
    item(unload),
    item({ kind: 'manual', packageId: 7002, label: '7002', reason: 'LABEL_DAMAGED', note: null }),
    item({ kind: 'issue', packageId: 7001, label: 'DMX-01', issue: 'damaged', note: null }),
  ])
  expect(dto.packages).toEqual([
    expect.objectContaining({ packageId: 7001, unloaded: true, issueKind: 'DAMAGED' }),
    expect.objectContaining({ packageId: 7002, unloaded: true, manualStatus: 'PENDING' }),
  ])
  expect(queued).toEqual(new Set([7001, 7002]))
})

test('bằng chứng chờ gửi không đổi kiện nào', () => {
  const draft = { photos: ['data:image/jpeg;base64,AA'], signature: null, recipientName: 'Anh Tư' }
  expect(overlaid(STOP, [item({ kind: 'proof', draft })])).toEqual({ dto: STOP, queued: new Set() })
})

test('việc của điểm khác, hoặc máy chủ đã từ chối, không áp lên', () => {
  const other = item(unload, { stop: { number: 3, ref: '903' } })
  const refused = item(unload, { error: { code: 'PACKAGE_NOT_AT_STOP' } })
  expect(overlaid(STOP, [other, refused])).toEqual({ dto: STOP, queued: new Set() })
})

test('điểm đang chờ hoàn tất: chỉ khi việc hoàn tất của đúng điểm đó còn chờ và chưa bị từ chối', () => {
  const complete = item({ kind: 'complete' })
  expect(completing([complete], '902')).toBe(true)
  expect(completing([complete], '903')).toBe(false)
  expect(completing([item(unload)], '902')).toBe(false)
  expect(completing([item({ kind: 'complete' }, { error: { code: 'STOP_NOT_COMPLETABLE' } })], '902')).toBe(false)
})
