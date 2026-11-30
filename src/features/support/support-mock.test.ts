import { resetMockDb } from '@/data/mock-db'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { mockSupportApi } from './support-mock'

const IMAGE = 'data:image/jpeg;base64,AAAA'

beforeEach(() => resetMockDb())

test('gửi yêu cầu kèm ảnh, trả lời kèm ảnh, đọc lại đủ', async () => {
  const driver = await signInAs(DRIVER_EMAIL)
  const ticket = await mockSupportApi.createTicket({ kind: 'TECHNICAL', title: 'Không quét được', description: 'Camera đen.', images: [IMAGE] })
  expect(ticket).toMatchObject({ status: 'OPEN', title: 'Không quét được', attachments: [IMAGE] })

  const author = { id: driver.id, name: driver.fullName, role: driver.role }
  await mockSupportApi.replyToTicket({ ticketId: ticket.id, text: 'Thêm ảnh.', images: [IMAGE], author })
  const read = await mockSupportApi.fetchTicket(ticket.id)
  expect(read.replies).toEqual([expect.objectContaining({ authorRole: 'driver', text: 'Thêm ảnh.', images: [IMAGE] })])
  expect((await mockSupportApi.listMyTickets()).map((item) => item.id)).toEqual([ticket.id])
})

test('người khác không thấy yêu cầu', async () => {
  await signInAs(DRIVER_EMAIL)
  const ticket = await mockSupportApi.createTicket({ kind: 'BILLING', title: 'Hoá đơn', description: 'Sai số.' })
  await signInAs(WAREHOUSE_EMAIL)
  expect(await mockSupportApi.listMyTickets()).toEqual([])
  await expect(mockSupportApi.fetchTicket(ticket.id)).rejects.toMatchObject({ code: 'NOT_FOUND' })
})
