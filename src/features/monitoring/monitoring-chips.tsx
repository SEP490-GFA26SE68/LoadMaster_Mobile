import { Chip } from '@/components/Chip'
import type { DeadlineStatus } from '@/domain/routing'
import { useT } from '@/lib/i18n'
import type { LocationSource, TripExceptionStatus } from '@/lib/mock-db'
import type { BadgeTone } from '@/theme/tokens'

/** Tông của mức hạn, như màn điểm giao của tài xế: kịp hạn xanh lá, sát hạn hổ phách, trễ hạn dự kiến đỏ — luôn kèm chữ. */
export const DEADLINE_TONE: Readonly<Record<DeadlineStatus, BadgeTone>> = { OK: 'success', AT_RISK: 'warning', MISSED: 'danger' }

/**
 * Mức hạn đọc được của chuyến hoặc của một điểm: `none` là không có hạn, `unknown` là có hạn mà chưa so được vì chưa có giờ đến
 * (chuyến không có tuyến), hoặc chưa đọc được điểm nào.
 */
export type DeadlineReading = DeadlineStatus | 'none' | 'unknown'

export function readDeadline(status: DeadlineStatus | null | undefined, stops: readonly { readonly deadline?: string }[]): DeadlineReading {
  if (status) return status
  return stops.length > 0 && stops.every((stop) => stop.deadline === undefined) ? 'none' : 'unknown'
}

/** Chip mức hạn; chưa biết thì không có chip, vì "Không có hạn" lúc đó là sai. */
export function DeadlineChip({ status }: { status: DeadlineReading }) {
  const t = useT()
  if (status === 'unknown') return null
  if (status === 'none') return <Chip tone="neutral" label={t('monitoring.list.noDeadline')} />
  return <Chip tone={DEADLINE_TONE[status]} label={t(`common.deadlineStatuses.${status}`)} />
}

/** Nguồn của vị trí xe: GPS thật xanh lá, mô phỏng xám — nhãn luôn đi kèm mọi chỗ hiện vị trí. */
export function SourceTag({ source }: { source: LocationSource }) {
  const t = useT()
  return <Chip tone={source === 'GPS' ? 'success' : 'neutral'} label={t(`monitoring.location.sources.${source}`)} />
}

const EXCEPTION_TONE: Readonly<Record<TripExceptionStatus, BadgeTone>> = { OPEN: 'warning', ESCALATED: 'azure', RESOLVED: 'success' }

/** Trạng thái của một sự cố cấp chuyến: chưa xử lý hổ phách, đã chuyển quản lý xanh lam, đã xử lý xanh lá. */
export function ExceptionStatusChip({ status }: { status: TripExceptionStatus }) {
  const t = useT()
  return <Chip tone={EXCEPTION_TONE[status]} label={t(`monitoring.exceptions.statuses.${status}`)} />
}
