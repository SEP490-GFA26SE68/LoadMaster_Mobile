import type { TicketReply } from '@/lib/mock-db'

import { mergeReplies, noteOfReplies, recentReplies, repliesOfNote, requestAttachmentsOfNote, supportNoteOfNote } from './support-note'

const IMAGE = 'data:image/jpeg;base64,AAAA'

const stored = (over: Record<string, unknown> = {}) => ({
  authorId: '7',
  authorName: 'Trần Văn Bình',
  authorRole: 'driver',
  text: 'Máy tôi không quét được mã.',
  at: '2026-11-30 08:15:00',
  ...over,
})

const reply = (over: Partial<TicketReply> = {}): TicketReply => ({
  authorId: '7',
  authorName: 'Trần Văn Bình',
  authorRole: 'driver',
  text: 'Máy tôi không quét được mã.',
  at: '2026-11-30T01:15:00.000Z',
  ...over,
})

describe('trao đổi ghi trong resolutionNote', () => {
  test('mảng JSON thành các lần trả lời, giờ Việt Nam đổi sang ISO, giữ ảnh', () => {
    expect(repliesOfNote(JSON.stringify([stored(), stored({ text: 'Ảnh đây.', images: [IMAGE] })]))).toEqual([
      reply(),
      reply({ text: 'Ảnh đây.', images: [IMAGE] }),
    ])
  })

  test('ghi chú chữ thường hay JSON hỏng không phải trao đổi', () => {
    expect(repliesOfNote(null)).toBeNull()
    expect(repliesOfNote('Đã xử lý ở bản mới.')).toBeNull()
    expect(repliesOfNote('[hỏng')).toBeNull()
  })

  test('bỏ mục không phải lần trả lời, vai trò lạ, giờ hỏng và ảnh không phải chuỗi', () => {
    const note = JSON.stringify([
      { type: 'requestAttachments', images: [IMAGE] },
      stored({ authorRole: 'alien' }),
      stored({ at: 'hôm qua' }),
      stored({ images: [IMAGE, 1] }),
    ])
    expect(repliesOfNote(note)).toEqual([reply()])
  })
})

test('ảnh gửi kèm yêu cầu đọc từ mục riêng của ghi chú', () => {
  expect(requestAttachmentsOfNote(JSON.stringify([{ type: 'requestAttachments', images: [IMAGE] }, stored({ images: ['x'] })]))).toEqual([IMAGE])
  expect(requestAttachmentsOfNote('Đã xử lý.')).toEqual([])
})

test('phản hồi của đội hỗ trợ: chữ thường, hoặc mục supportNote của mảng', () => {
  expect(supportNoteOfNote('Đã xử lý ở bản mới.')).toBe('Đã xử lý ở bản mới.')
  expect(supportNoteOfNote(JSON.stringify([stored(), { type: 'supportNote', text: 'Đã hoàn credit.' }]))).toBe('Đã hoàn credit.')
  expect(supportNoteOfNote(JSON.stringify([stored()]))).toBeUndefined()
  expect(supportNoteOfNote('   ')).toBeUndefined()
})

test('gộp trao đổi của ghi chú với bảng: không lặp, giữ bản có ảnh, theo thời gian', () => {
  const later = reply({ text: 'Đã ghi nhận.', authorRole: 'systemSupporter', authorName: 'Hỗ trợ', at: '2026-11-30T02:00:00.000Z' })
  expect(mergeReplies([later, reply({ images: [IMAGE] })], [reply()])).toEqual([reply({ images: [IMAGE] }), later])
})

describe('ghi chú gửi máy chủ khi trả lời kèm ảnh', () => {
  test('giữ ảnh gửi kèm yêu cầu, thay các lần trả lời cũ bằng danh sách mới theo giờ Việt Nam', () => {
    const existing = JSON.stringify([{ type: 'requestAttachments', images: [IMAGE] }, stored({ text: 'cũ' })])
    expect(JSON.parse(noteOfReplies([reply({ images: [IMAGE] })], existing))).toEqual([
      { type: 'requestAttachments', images: [IMAGE] },
      stored({ images: [IMAGE] }),
    ])
  })

  test('ghi chú chữ thường của đội hỗ trợ giữ lại thành mục riêng', () => {
    expect(JSON.parse(noteOfReplies([reply()], 'Đã xử lý.'))).toEqual([{ type: 'supportNote', text: 'Đã xử lý.' }, stored()])
  })
})

test('chỉ giữ hai ngày có trao đổi gần nhất, ngày tính theo giờ Việt Nam', () => {
  const at = (iso: string) => reply({ text: iso, at: iso })
  // 17:30Z ngày 27 đã là ngày 28 ở Việt Nam
  const kept = recentReplies([at('2026-11-30T01:00:00.000Z'), at('2026-11-27T17:30:00.000Z'), at('2026-11-27T10:00:00.000Z')])
  expect(kept.map((item) => item.at)).toEqual(['2026-11-27T17:30:00.000Z', '2026-11-30T01:00:00.000Z'])
})
