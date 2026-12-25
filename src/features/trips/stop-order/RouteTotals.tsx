import { AppText } from '@/components/AppText'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'

import { durationLabel } from '../detail/route-view'
import type { RouteFigures } from './stop-order-model'

/** Quãng đường và thời gian chạy của một tuyến. Số nào máy chủ không trả thì bỏ hẳn, không ghi 0. */
export function RouteTotals({ figures }: { readonly figures: RouteFigures }) {
  const t = useT()
  const format = useFormat()
  const styles = useStyles()
  const { distanceKm, totalMinutes } = figures
  if (distanceKm === undefined || totalMinutes === undefined) return null
  return <AppText style={styles.number}>{t('trips.routePlan.summary', { km: format.decimal(distanceKm), duration: durationLabel(totalMinutes, t, format) })}</AppText>
}

const useStyles = createStyles(() => ({
  number: { fontVariant: ['tabular-nums'] },
}))
