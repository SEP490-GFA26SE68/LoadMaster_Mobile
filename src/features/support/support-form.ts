import { z } from 'zod'

import type { MessageKey, TFunction } from '@/lib/i18n'
import { MAX_TICKET_TEXT, MAX_TICKET_TITLE } from '@/lib/mock-db'

/** Câu lỗi của schema là key từ điển: màn dịch khi hiện (`supportErrorText`). */
const message = (key: MessageKey) => ({ message: key })

/** Loại người dùng tự chọn; mở khoá dùng thử là yêu cầu của màn khoá tài khoản. */
export const TICKET_FORM_KINDS = ['TECHNICAL', 'BILLING'] as const

/** Độ dài như máy chủ nhận. */
export const ticketFormSchema = z.object({
  kind: z.enum(TICKET_FORM_KINDS),
  title: z.string().trim().min(1, message('support.form.errors.subjectRequired')).max(MAX_TICKET_TITLE, message('support.form.errors.subjectTooLong')),
  description: z.string().trim().min(1, message('support.form.errors.bodyRequired')).max(MAX_TICKET_TEXT, message('support.form.errors.bodyTooLong')),
})

export type TicketFormValues = z.infer<typeof ticketFormSchema>

export const replyFormSchema = z.object({
  text: z.string().trim().min(1, message('support.thread.errors.replyRequired')).max(MAX_TICKET_TEXT, message('support.thread.errors.replyTooLong')),
})

export type ReplyFormValues = z.infer<typeof replyFormSchema>

/** Câu lỗi của một ô; câu quá dài nói luôn độ dài tối đa của đúng ô đó. */
export function supportErrorText(t: TFunction, key: string | undefined): string | undefined {
  if (key === undefined) return undefined
  const max = key === 'support.form.errors.subjectTooLong' ? MAX_TICKET_TITLE : MAX_TICKET_TEXT
  return (t as unknown as (key: string, params: { max: number }) => string)(key, { max })
}
