import { isoFromBackend } from '@/lib/office-backend'
import type { TicketReply } from '@/lib/mock-db'
import { ROLES } from '@/types/user'

/**
 * Phần trao đổi máy chủ giữ trong `resolutionNote` của yêu cầu hỗ trợ, như `support-chat.ts` của web: ảnh gửi kèm yêu cầu, lần trả lời
 * **kèm ảnh** (bảng trao đổi chỉ nhận chữ) và trao đổi của các yêu cầu cũ, là một mảng JSON; chữ thường là phản hồi đội hỗ trợ ghi tay. Hàm thuần.
 */

/** Ghi chú chỉ mang trao đổi của hai ngày (giờ Việt Nam) có hoạt động gần nhất, như máy chủ giữ. */
const MAX_NOTE_DAYS = 2

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000

/** Mốc ISO của app → `yyyy-MM-dd HH:mm:ss` giờ Việt Nam. */
const noteTimestamp = (iso: string): string =>
  new Date(Date.parse(iso) + VIETNAM_OFFSET_MS).toISOString().slice(0, 19).replace('T', ' ')

const byTime = <T extends { at: string }>(items: readonly T[]): T[] => [...items].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))

type Item = Readonly<Record<string, unknown>>

const asItem = (value: unknown): Item | null => (typeof value === 'object' && value !== null ? (value as Item) : null)

const REPLY_FIELDS = ['authorId', 'authorName', 'authorRole', 'text', 'at'] as const

type StoredReply = Item & Readonly<Record<(typeof REPLY_FIELDS)[number], string>>

const isStoredReply = (item: Item | null): item is StoredReply => item !== null && REPLY_FIELDS.every((key) => typeof item[key] === 'string')

/** Mảng JSON của ghi chú; `null` khi ghi chú trống, là chữ thường hay JSON hỏng. */
function noteItems(note: string | null | undefined): (Item | null)[] | null {
  const text = note?.trim() ?? ''
  if (!text.startsWith('[')) return null
  try {
    const parsed: unknown = JSON.parse(text)
    return Array.isArray(parsed) ? parsed.map(asItem) : null
  } catch {
    return null
  }
}

const isText = (value: unknown): value is string => typeof value === 'string'

function replyOfItem(item: StoredReply): TicketReply | null {
  const authorRole = ROLES.find((role) => role === item.authorRole)
  if (authorRole === undefined) return null
  let at: string
  try {
    at = isoFromBackend(item.at)
  } catch {
    return null
  }
  const images = Array.isArray(item.images) && item.images.length > 0 && item.images.every(isText) ? item.images : null
  return { authorId: item.authorId, authorName: item.authorName, authorRole, text: item.text, at, ...(images === null ? {} : { images }) }
}

/** Trao đổi ghi trong `resolutionNote`; `null` khi trường không phải mảng trao đổi. Mục lạ, vai trò lạ, giờ hỏng thì bỏ mục đó. */
export function repliesOfNote(note: string | null): TicketReply[] | null {
  return noteItems(note)?.flatMap((item) => (isStoredReply(item) ? (replyOfItem(item) ?? []) : [])) ?? null
}

/** Ảnh người dùng gửi kèm lúc tạo yêu cầu. */
export function requestAttachmentsOfNote(note: string | null): string[] {
  return (noteItems(note) ?? []).flatMap((item) =>
    item?.type === 'requestAttachments' && Array.isArray(item.images) ? item.images.filter(isText) : [],
  )
}

/** Phản hồi đội hỗ trợ ghi tay: cả ghi chú khi là chữ thường, hoặc mục `supportNote` của mảng. */
export function supportNoteOfNote(note: string | null): string | undefined {
  const items = noteItems(note)
  const text = items === null ? note : items.find((item) => item?.type === 'supportNote')?.text
  return isText(text) && text.trim() !== '' ? text : undefined
}

/** Gộp trao đổi của ghi chú với bảng của máy chủ, theo thời gian; lần trả lời có ở cả hai nơi thì giữ bản có ảnh. */
export function mergeReplies(noteReplies: readonly TicketReply[], tableReplies: readonly TicketReply[]): TicketReply[] {
  const unique = new Map<string, TicketReply>()
  for (const reply of [...noteReplies, ...tableReplies]) {
    const key = JSON.stringify([reply.authorName, reply.authorRole, reply.text, Date.parse(reply.at)])
    const previous = unique.get(key)
    if (previous === undefined || (!previous.images?.length && reply.images?.length)) unique.set(key, reply)
  }
  return byTime([...unique.values()])
}

/** Chỉ các lần trả lời thuộc những ngày (giờ Việt Nam) có hoạt động gần nhất, theo thời gian. */
export function recentReplies<T extends { at: string }>(replies: readonly T[], maxDays = MAX_NOTE_DAYS): T[] {
  const dayOf = (reply: T) => noteTimestamp(reply.at).slice(0, 10)
  const days = new Set([...new Set(replies.map(dayOf))].sort().slice(-maxDays))
  return byTime(replies.filter((reply) => days.has(dayOf(reply))))
}

/** Ghi chú mới khi trả lời kèm ảnh: trao đổi gần đây, giữ ảnh gửi kèm yêu cầu và phản hồi chữ thường có từ trước. */
export function noteOfReplies(replies: readonly TicketReply[], existingNote?: string): string {
  const items = noteItems(existingNote)
  const note = existingNote?.trim() ?? ''
  const plainNote = note === '' ? [] : [{ type: 'supportNote', text: existingNote }]
  const retained = items === null ? plainNote : items.filter((item) => !isStoredReply(item))
  return JSON.stringify([...retained, ...recentReplies(replies).map((reply) => ({ ...reply, at: noteTimestamp(reply.at) }))])
}
