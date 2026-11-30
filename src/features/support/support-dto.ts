import { ApiError } from '@/data/http'
import { roleOfBackend } from '@/features/auth/backend-user'
import { BACKEND_TICKET_STATUSES, type NewSupportTicket, type SupportTicket, type TicketKind, type TicketReply } from '@/lib/mock-db'
import { isoFromBackend, optionalIso, pick } from '@/lib/office-backend'
import { ROLES, type Role } from '@/types/user'

import { mergeReplies, repliesOfNote, requestAttachmentsOfNote, supportNoteOfNote } from './support-note'

/** Yêu cầu hỗ trợ và trao đổi của backend → kiểu của app, như `support-dto.ts` của web. Kiểu DTO không ra khỏi adapter `http`. */

export type SupportTicketDto = {
  id: number
  ticketCode?: string | null
  subject: string
  description?: string | null
  category: string
  status: string
  requesterId?: number | null
  requesterName?: string | null
  requesterEmail?: string | null
  companyId?: number | null
  companyName?: string | null
  assignedToId?: number | null
  assignedToName?: string | null
  resolutionNote?: string | null
  createdAt: string
  updatedAt?: string | null
}

export type TicketReplyDto = {
  authorId?: string | number | null
  authorName?: string | null
  authorRole: string
  message: string
  images?: string[] | null
  createdAt: string
}

export type TicketThreadDto = { ticket: SupportTicketDto; replies?: TicketReplyDto[] | null }

const KIND_OF_CATEGORY: Readonly<Record<string, TicketKind>> = {
  SYSTEM_BUG: 'TECHNICAL',
  ALGORITHM_ERROR: 'TECHNICAL',
  BILLING: 'BILLING',
  TRIAL_ACCOUNT_UNLOCK: 'TRIAL_ACCOUNT_UNLOCK',
}

const filled = (value: string | null | undefined): string | undefined =>
  value !== null && value !== undefined && value.trim() !== '' ? value : undefined

const idText = (value: string | number | null | undefined): string => (value === null || value === undefined ? '' : String(value))

/** `null` khi nhóm hay trạng thái ngoài hợp đồng: màn không có câu cho nó. */
export function ticketOf(dto: SupportTicketDto): SupportTicket | null {
  const kind = KIND_OF_CATEGORY[dto.category]
  const status = pick(BACKEND_TICKET_STATUSES, dto.status)
  if (kind === undefined || status === undefined) return null

  const note = dto.resolutionNote ?? null
  const replies = repliesOfNote(note) ?? []
  const attachments = requestAttachmentsOfNote(note)
  const code = filled(dto.ticketCode)
  const companyName = filled(dto.companyName)
  const resolutionNote = supportNoteOfNote(note)
  const rawNote = filled(note)
  const createdAt = isoFromBackend(dto.createdAt)
  return {
    id: String(dto.id),
    ...(code === undefined ? {} : { code }),
    companyId: idText(dto.companyId),
    ...(companyName === undefined ? {} : { companyName }),
    senderId: idText(dto.requesterId),
    senderName: dto.requesterName ?? dto.requesterEmail ?? '',
    ...(status === 'IN_PROGRESS' ? assigneeOf(dto) : {}),
    kind,
    title: dto.subject,
    description: dto.description ?? '',
    status,
    replies,
    ...(attachments.length === 0 ? {} : { attachments }),
    ...(resolutionNote === undefined ? {} : { resolutionNote }),
    ...(rawNote === undefined ? {} : { resolutionNoteRaw: rawNote }),
    createdAt,
    updatedAt: optionalIso(dto.updatedAt) ?? replies.at(-1)?.at ?? createdAt,
  }
}

/** Người nhận xử lý: chỉ có nghĩa khi yêu cầu đang được xử lý. */
function assigneeOf(dto: SupportTicketDto): Pick<SupportTicket, 'assignedToId' | 'assignedToName'> {
  const id = idText(dto.assignedToId)
  const name = filled(dto.assignedToName)
  return { ...(id === '' ? {} : { assignedToId: id }), ...(name === undefined ? {} : { assignedToName: name }) }
}

/** Như `ticketOf`, cho một yêu cầu phải đọc được: ngoài hợp đồng là lỗi của máy chủ. */
export function requiredTicket(dto: SupportTicketDto): SupportTicket {
  const ticket = ticketOf(dto)
  if (ticket === null) throw new ApiError('SERVER_ERROR')
  return ticket
}

const replyRoleOf = (code: string): Role | null => roleOfBackend(code) ?? ROLES.find((role) => role === code) ?? null

function replyOf(dto: TicketReplyDto): TicketReply | null {
  const authorRole = replyRoleOf(dto.authorRole)
  if (authorRole === null) return null
  const images = dto.images ?? []
  return {
    authorId: idText(dto.authorId),
    authorName: dto.authorName ?? '',
    authorRole,
    text: dto.message,
    ...(images.length === 0 ? {} : { images }),
    at: isoFromBackend(dto.createdAt),
  }
}

/** Yêu cầu kèm cả cuộc trao đổi: bảng của máy chủ, cộng lần trả lời kèm ảnh nằm ở ghi chú (yêu cầu cũ chưa có dòng nào thì cả ghi chú). */
export function threadOf({ ticket: dto, replies }: TicketThreadDto): SupportTicket {
  const ticket = requiredTicket(dto)
  const tableReplies = (replies ?? []).flatMap((reply) => replyOf(reply) ?? [])
  const noteReplies = tableReplies.length === 0 ? ticket.replies : ticket.replies.filter((reply) => reply.images !== undefined)
  return { ...ticket, replies: mergeReplies(noteReplies, tableReplies) }
}

export function ticketCreateBody({ kind, title, description, images = [] }: NewSupportTicket) {
  return {
    subject: title,
    description,
    ...(kind === 'BILLING' ? { category: 'BILLING', priority: 'MEDIUM' } : { category: 'SYSTEM_BUG', priority: 'HIGH' }),
    ...(images.length === 0 ? {} : { resolutionNote: JSON.stringify([{ type: 'requestAttachments', images }]) }),
  }
}
