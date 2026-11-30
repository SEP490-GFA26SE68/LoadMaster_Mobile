import { api, type ApiClient } from '@/data/http'

import type { SupportApi } from './support-api'
import { requiredTicket, threadOf, ticketCreateBody, ticketOf, type SupportTicketDto, type TicketThreadDto } from './support-dto'
import { noteOfReplies } from './support-note'

const TICKETS = '/api/support-tickets'

/** Gửi ảnh qua mạng di động lâu hơn một lệnh thường. */
const UPLOAD_TIMEOUT_MS = 60_000

/**
 * Backend của yêu cầu hỗ trợ. Máy chủ tự lọc: người của công ty chỉ đọc được yêu cầu mình gửi. Bảng trao đổi của máy chủ chỉ nhận chữ nên
 * lần trả lời kèm ảnh ghi vào `resolutionNote` (như web): đọc trao đổi mới nhất trước để không ghi đè lần trả lời vừa có.
 */
export function httpSupportApi({ client = api }: { readonly client?: () => ApiClient } = {}): SupportApi {
  const ticketPath = (ticketId: string) => `${TICKETS}/${encodeURIComponent(ticketId)}`
  const readThread = async (ticketId: string) => threadOf(await client().get<TicketThreadDto>(`${ticketPath(ticketId)}/replies`))

  return {
    async listMyTickets() {
      const tickets = await client().get<SupportTicketDto[] | null>(TICKETS)
      return (tickets ?? []).flatMap((dto) => ticketOf(dto) ?? []).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    },

    fetchTicket: readThread,

    async createTicket(input) {
      const timeout = input.images?.length ? { timeoutMs: UPLOAD_TIMEOUT_MS } : {}
      return requiredTicket(await client().post<SupportTicketDto>(TICKETS, { body: ticketCreateBody(input), ...timeout }))
    },

    async replyToTicket({ ticketId, text, images, author }) {
      const message = text.trim()
      if (images.length === 0) {
        return threadOf(await client().post<TicketThreadDto>(`${ticketPath(ticketId)}/replies`, { body: { message } }))
      }
      const current = await readThread(ticketId)
      const reply = { authorId: author.id, authorName: author.name, authorRole: author.role, text: message, images, at: new Date().toISOString() }
      const resolutionNote = noteOfReplies([...current.replies, reply], current.resolutionNoteRaw)
      await client().patch(ticketPath(ticketId), { body: { resolutionNote }, timeoutMs: UPLOAD_TIMEOUT_MS })
      return readThread(ticketId)
    },
  }
}
