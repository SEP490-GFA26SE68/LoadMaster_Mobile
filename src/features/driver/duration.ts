import type { TFunction } from '@/lib/i18n'

/** Thời lượng tính bằng giây thành "45 phút" / "2 giờ 10 phút". */
export function durationText(seconds: number, t: TFunction): string {
  const total = Math.round(seconds / 60)
  if (total < 60) return t('driver.detail.minutes', { mins: total })
  return t('driver.detail.hoursAndMinutes', { hours: Math.floor(total / 60), mins: total % 60 })
}
