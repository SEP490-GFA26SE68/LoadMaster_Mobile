import { getMockDb } from '@/data/mock-db'

import type { SupportApi } from './support-api'

/** Kho mẫu: kho tự lọc yêu cầu theo người gửi và tự kiểm độ dài, số ảnh, yêu cầu đã đóng. */
export const mockSupportApi: SupportApi = {
  listMyTickets: () => getMockDb().listSupportTickets(),
  fetchTicket: (ticketId) => getMockDb().getSupportTicket(ticketId),
  createTicket: (input) => getMockDb().createSupportTicket(input),
  replyToTicket: ({ ticketId, text, images }) => getMockDb().replyToSupportTicket(ticketId, text, [...images]),
}
