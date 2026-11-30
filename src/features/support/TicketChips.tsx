import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import type { TicketKind, TicketStatus } from '@/lib/mock-db'
import type { BadgeTone } from '@/theme/tokens'

/** Cùng màu với web: Mở chờ người xử lý, Đang xử lý là đang chạy, Đã giải quyết là xong việc, Đã đóng là cất đi. */
const STATUS_TONES: Record<TicketStatus, BadgeTone> = { OPEN: 'warning', IN_PROGRESS: 'azure', RESOLVED: 'success', CLOSED: 'neutral' }

const KIND_TONES: Record<TicketKind, BadgeTone> = { TECHNICAL: 'neutral', BILLING: 'cyan', TRIAL_ACCOUNT_UNLOCK: 'warning' }

export function TicketStatusChip({ status }: { readonly status: TicketStatus }) {
  const t = useT()
  return <Chip tone={STATUS_TONES[status]} label={t(`support.statuses.${status}`)} />
}

export function TicketKindChip({ kind }: { readonly kind: TicketKind }) {
  const t = useT()
  return <Chip tone={KIND_TONES[kind]} label={t(`support.kinds.${kind}`)} />
}
