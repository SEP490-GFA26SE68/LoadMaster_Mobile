import type { TFunction } from '@/lib/i18n'
import type { TripSubStatus } from '@/types/trip'

/** Chữ của dòng phụ dưới trạng thái chuyến, như `TripSubStatusTag` vẽ — cho tên đọc của dòng và cho báo cáo. */
export function subLabel(sub: TripSubStatus, t: TFunction): string {
  if (sub.kind === 'staging' || sub.kind === 'loading') return t(`status.sub.${sub.kind}`, { recorded: sub.recorded, total: sub.total })
  if (sub.kind === 'manualPending') return t('status.sub.manualPending', { count: sub.count })
  return t(`status.sub.${sub.kind}`)
}
