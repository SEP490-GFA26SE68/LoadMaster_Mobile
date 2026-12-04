import { fail, failure, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpSupportApi } from './support-http'

const LIST = 'GET /api/support-tickets'
const CREATE = 'POST /api/support-tickets'
const THREAD = 'GET /api/support-tickets/31/replies'
const REPLY = 'POST /api/support-tickets/31/replies'
const PATCH = 'PATCH /api/support-tickets/31'
const IMAGE = 'data:image/jpeg;base64,AAAA'

const TICKET = {
  id: 31,
  ticketCode: 'TCK-20261130-0003',
  subject: 'Không quét được mã QR',
  description: 'Camera mở nhưng không nhận nhãn.',
  category: 'SYSTEM_BUG',
  status: 'OPEN',
  requesterId: 7,
  requesterName: 'Trần Văn Bình',
  requesterEmail: 'binh@example.com',
  companyId: 2,
  companyName: 'Long Bình',
  assignedToId: null,
  assignedToName: null,
  resolutionNote: null,
  createdAt: '2026-11-30T08:00:00.123456',
  updatedAt: '2026-11-30T09:30:00',
}

const SUPPORT_REPLY = {
  id: 5,
  authorId: 'sup-1',
  authorName: 'Hỗ trợ LoadMaster',
  authorRole: 'SYSTEM_SUPPORTER',
  message: 'Anh thử lau ống kính giúp em.',
  images: null,
  createdAt: '2026-11-30 09:30:00',
}

const AUTHOR = { id: '7', name: 'Trần Văn Bình', role: 'driver' } as const

function supportOn(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, support: httpSupportApi({ client: () => client }) }
}

describe('danh sách yêu cầu của tôi', () => {
  test('đổi yêu cầu của máy chủ sang kiểu của app, mới hoạt động trước', async () => {
    const older = { ...TICKET, id: 30, ticketCode: 'TCK-20261129-0001', category: 'BILLING', updatedAt: '2026-11-29T10:00:00' }
    const { support } = supportOn({ [LIST]: () => ok([older, TICKET]) })
    const tickets = await support.listMyTickets()
    expect(tickets.map((ticket) => ticket.id)).toEqual(['31', '30'])
    expect(tickets[0]).toEqual({
      id: '31',
      code: 'TCK-20261130-0003',
      companyId: '2',
      companyName: 'Long Bình',
      senderId: '7',
      senderName: 'Trần Văn Bình',
      kind: 'TECHNICAL',
      title: 'Không quét được mã QR',
      description: 'Camera mở nhưng không nhận nhãn.',
      status: 'OPEN',
      replies: [],
      createdAt: '2026-11-30T01:00:00.123Z',
      updatedAt: '2026-11-30T02:30:00.000Z',
    })
    expect(tickets[1]?.kind).toBe('BILLING')
  })

  test('lỗi thuật toán là Kỹ thuật, nhóm mở khoá giữ nguyên; nhóm hay trạng thái lạ không vào danh sách', async () => {
    const { support } = supportOn({
      [LIST]: () =>
        ok([
          { ...TICKET, id: 1, category: 'ALGORITHM_ERROR' },
          { ...TICKET, id: 2, category: 'TRIAL_ACCOUNT_UNLOCK', status: 'RESOLVED' },
          { ...TICKET, id: 3, category: 'OTHER' },
          { ...TICKET, id: 4, status: 'ARCHIVED' },
        ]),
    })
    const tickets = await support.listMyTickets()
    expect(tickets.map((ticket) => [ticket.id, ticket.kind, ticket.status])).toEqual([
      ['1', 'TECHNICAL', 'OPEN'],
      ['2', 'TRIAL_ACCOUNT_UNLOCK', 'RESOLVED'],
    ])
  })

  test('người nhận xử lý chỉ hiện khi đang xử lý; máy chủ cũ không trả updatedAt thì lấy lúc gửi', async () => {
    const assigned = { ...TICKET, assignedToId: 9, assignedToName: 'Lan', updatedAt: undefined }
    const { support } = supportOn({ [LIST]: () => ok([{ ...assigned, status: 'IN_PROGRESS' }, { ...assigned, id: 32, status: 'CLOSED' }]) })
    const [inProgress, closed] = await support.listMyTickets()
    expect(inProgress).toMatchObject({ assignedToName: 'Lan', updatedAt: '2026-11-30T01:00:00.123Z' })
    expect(closed).not.toHaveProperty('assignedToName')
  })
})

describe('gửi yêu cầu', () => {
  test('kỹ thuật là SYSTEM_BUG mức cao, không ảnh thì không có ghi chú', async () => {
    const { support, calls } = supportOn({ [CREATE]: () => ({ ...ok(TICKET), status: 201 }) })
    const ticket = await support.createTicket({ kind: 'TECHNICAL', title: 'Không quét được mã QR', description: 'Camera mở nhưng không nhận nhãn.' })
    expect(calls[0]?.body).toEqual({
      subject: 'Không quét được mã QR',
      description: 'Camera mở nhưng không nhận nhãn.',
      category: 'SYSTEM_BUG',
      priority: 'HIGH',
    })
    expect(ticket).toMatchObject({ id: '31', code: 'TCK-20261130-0003' })
  })

  test('thanh toán là BILLING mức trung bình; ảnh đi trong ghi chú của yêu cầu', async () => {
    const { support, calls } = supportOn({ [CREATE]: () => ok({ ...TICKET, category: 'BILLING' }) })
    await support.createTicket({ kind: 'BILLING', title: 'Sai số', description: 'Xem ảnh.', images: [IMAGE] })
    expect(calls[0]?.body).toEqual({
      subject: 'Sai số',
      description: 'Xem ảnh.',
      category: 'BILLING',
      priority: 'MEDIUM',
      resolutionNote: JSON.stringify([{ type: 'requestAttachments', images: [IMAGE] }]),
    })
  })

  test('máy chủ trả nhóm lạ là lỗi máy chủ; mã lỗi của máy chủ đi thẳng', async () => {
    const input = { kind: 'TECHNICAL', title: 'a', description: 'b' } as const
    const odd = supportOn({ [CREATE]: () => ok({ ...TICKET, category: 'OTHER' }) })
    expect((await failure(() => odd.support.createTicket(input))).code).toBe('SERVER_ERROR')
    const refused = supportOn({ [CREATE]: () => fail(400, 'INVALID_INPUT') })
    expect((await failure(() => refused.support.createTicket(input))).code).toBe('INVALID_INPUT')
  })
})

describe('trao đổi của một yêu cầu', () => {
  test('đọc yêu cầu kèm trao đổi; vai trò lạ thì bỏ lần trả lời đó', async () => {
    const { support } = supportOn({
      [THREAD]: () => ok({ ticket: TICKET, replies: [SUPPORT_REPLY, { ...SUPPORT_REPLY, id: 6, authorRole: 'ALIEN' }] }),
    })
    const ticket = await support.fetchTicket('31')
    expect(ticket.replies).toEqual([
      {
        authorId: 'sup-1',
        authorName: 'Hỗ trợ LoadMaster',
        authorRole: 'systemSupporter',
        text: 'Anh thử lau ống kính giúp em.',
        at: '2026-11-30T02:30:00.000Z',
      },
    ])
  })

  test('lần trả lời kèm ảnh nằm ở ghi chú được gộp với bảng; ảnh gửi kèm yêu cầu và phản hồi đội hỗ trợ đọc riêng', async () => {
    const note = JSON.stringify([
      { type: 'requestAttachments', images: [IMAGE] },
      { type: 'supportNote', text: 'Đang kiểm tra.' },
      { authorId: '7', authorName: 'Trần Văn Bình', authorRole: 'driver', text: 'Ảnh đây.', at: '2026-11-30 09:00:00', images: [IMAGE] },
      { authorId: '7', authorName: 'Trần Văn Bình', authorRole: 'driver', text: 'Chữ cũ.', at: '2026-11-30 08:30:00' },
    ])
    const { support } = supportOn({ [THREAD]: () => ok({ ticket: { ...TICKET, resolutionNote: note }, replies: [SUPPORT_REPLY] }) })
    const ticket = await support.fetchTicket('31')
    expect(ticket.attachments).toEqual([IMAGE])
    expect(ticket.resolutionNote).toBe('Đang kiểm tra.')
    expect(ticket.replies.map((reply) => [reply.text, reply.images])).toEqual([
      ['Ảnh đây.', [IMAGE]],
      ['Anh thử lau ống kính giúp em.', undefined],
    ])
  })

  test('yêu cầu cũ chưa có dòng nào ở bảng: trao đổi đọc từ ghi chú', async () => {
    const note = JSON.stringify([
      { authorId: '7', authorName: 'Trần Văn Bình', authorRole: 'driver', text: 'Chữ cũ.', at: '2026-11-30 08:30:00' },
    ])
    const { support } = supportOn({ [THREAD]: () => ok({ ticket: { ...TICKET, resolutionNote: note }, replies: null }) })
    expect((await support.fetchTicket('31')).replies.map((reply) => reply.text)).toEqual(['Chữ cũ.'])
  })

  test('yêu cầu của người khác: SUPPORT_TICKET_NOT_FOUND', async () => {
    const { support } = supportOn({ [THREAD]: () => fail(404, 'SUPPORT_TICKET_NOT_FOUND') })
    expect((await failure(() => support.fetchTicket('31'))).code).toBe('SUPPORT_TICKET_NOT_FOUND')
  })
})

describe('trả lời', () => {
  test('chỉ chữ: ghi vào bảng trao đổi, bỏ khoảng trắng thừa', async () => {
    const { support, calls } = supportOn({ [REPLY]: () => ok({ ticket: TICKET, replies: [SUPPORT_REPLY] }) })
    const ticket = await support.replyToTicket({ ticketId: '31', text: '  Đã lau, vẫn vậy.  ', images: [], author: AUTHOR })
    expect(calls.map((call) => [call.method, call.path, call.body])).toEqual([
      ['POST', '/api/support-tickets/31/replies', { message: 'Đã lau, vẫn vậy.' }],
    ])
    expect(ticket.replies).toHaveLength(1)
  })

  test('kèm ảnh: đọc trao đổi mới nhất, ghi cả vào ghi chú rồi đọc lại', async () => {
    const note = JSON.stringify([{ type: 'requestAttachments', images: [IMAGE] }])
    const { support, calls } = supportOn({
      [THREAD]: () => ok({ ticket: { ...TICKET, resolutionNote: note }, replies: [SUPPORT_REPLY] }),
      [PATCH]: () => ok(TICKET),
    })
    await support.replyToTicket({ ticketId: '31', text: ' Ảnh đây. ', images: [IMAGE], author: AUTHOR })
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([THREAD, PATCH, THREAD])
    const { resolutionNote } = calls[1]?.body as { resolutionNote: string }
    expect(JSON.parse(resolutionNote)).toEqual([
      { type: 'requestAttachments', images: [IMAGE] },
      {
        authorId: 'sup-1',
        authorName: 'Hỗ trợ LoadMaster',
        authorRole: 'systemSupporter',
        text: 'Anh thử lau ống kính giúp em.',
        at: '2026-11-30 09:30:00',
      },
      expect.objectContaining({ authorId: '7', authorName: 'Trần Văn Bình', authorRole: 'driver', text: 'Ảnh đây.', images: [IMAGE] }),
    ])
  })

  test('yêu cầu đã đóng: SUPPORT_TICKET_CLOSED', async () => {
    const { support } = supportOn({ [REPLY]: () => fail(409, 'SUPPORT_TICKET_CLOSED') })
    const run = () => support.replyToTicket({ ticketId: '31', text: 'a', images: [], author: AUTHOR })
    expect((await failure(run)).code).toBe('SUPPORT_TICKET_CLOSED')
  })
})
