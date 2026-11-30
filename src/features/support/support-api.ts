/**
 * Hàm → endpoint backend; mỗi nguồn là một adapter (`support-mock.ts` kho mẫu, `support-http.ts` backend).
 *   listMySupportTickets   GET   /api/support-tickets
 *   fetchSupportTicket     GET   /api/support-tickets/{id}/replies
 *   createSupportTicket    POST  /api/support-tickets
 *   replyToSupportTicket   POST  /api/support-tickets/{id}/replies — kèm ảnh: PATCH /api/support-tickets/{id}
 */
import { createAdapter } from '@/data/adapter'
import type { NewSupportTicket, SupportTicket } from '@/lib/mock-db'
import type { Role } from '@/types/user'

import { httpSupportApi } from './support-http'
import { mockSupportApi } from './support-mock'

export type SupportReplyInput = {
  readonly ticketId: string
  readonly text: string
  /** Ảnh dạng data URL, đã thu nhỏ. */
  readonly images: readonly string[]
  /** Người đang trả lời: lần trả lời kèm ảnh nằm ở ghi chú của yêu cầu nên app phải tự ghi ai viết. */
  readonly author: { readonly id: string; readonly name: string; readonly role: Role }
}

export type SupportApi = {
  listMyTickets(): Promise<SupportTicket[]>
  fetchTicket(ticketId: string): Promise<SupportTicket>
  createTicket(input: NewSupportTicket): Promise<SupportTicket>
  replyToTicket(input: SupportReplyInput): Promise<SupportTicket>
}

const adapter = createAdapter<SupportApi>('support', { mock: () => mockSupportApi, http: () => httpSupportApi() })

// GET /api/support-tickets
export function listMySupportTickets(): Promise<SupportTicket[]> {
  return adapter().listMyTickets()
}

// GET /api/support-tickets/{id}/replies
export function fetchSupportTicket(ticketId: string): Promise<SupportTicket> {
  return adapter().fetchTicket(ticketId)
}

// POST /api/support-tickets
export function createSupportTicket(input: NewSupportTicket): Promise<SupportTicket> {
  return adapter().createTicket(input)
}

// POST /api/support-tickets/{id}/replies (kèm ảnh: PATCH /api/support-tickets/{id})
export function replyToSupportTicket(input: SupportReplyInput): Promise<SupportTicket> {
  return adapter().replyToTicket(input)
}
