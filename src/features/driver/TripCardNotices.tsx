import { CircleCheck, Clock } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripRow } from './driver-model'
import { durationText } from './duration'
import { myTripGroup } from './my-trips'
import { useDriverCapabilities } from './useDriverQueries'

/** Thẻ có dòng giờ (dự kiến xong, hay lúc hoàn thành) không — để hàng số bên trên biết có kẻ đường dưới. */
export function completionShown(trip: DriverTripRow): boolean {
  if (trip.status === 'DELIVERED') return trip.completedAt !== undefined
  return trip.estimatedCompletionTime !== undefined || trip.estimatedDurationSeconds !== undefined
}

/** Thẻ có thông báo nào (`TripNotices`) không. */
export function noticesShown(trip: DriverTripRow): boolean {
  const group = myTripGroup(trip)
  return trip.recheck > 0 || group === 'preparing' || group === 'upcoming' || trip.status === 'PLANNED'
}

/**
 * Một dòng giờ có icon nhỏ, không khung màu: "Dự kiến xong 09:13 · 1 giờ 29 phút" của chuyến chưa giao (giờ đậm; khác ngày hôm nay thì kèm
 * ngày), hoặc lúc hoàn thành của chuyến đã giao kèm số sự cố giao (chữ hổ phách — cần chú ý).
 */
export function CompletionLine({ trip }: { readonly trip: DriverTripRow }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()

  if (trip.status === 'DELIVERED') {
    if (trip.completedAt === undefined) return null
    return (
      <View style={styles.line}>
        <CircleCheck color={badgeTones.success.fg} size={18} strokeWidth={1.5} style={styles.icon} />
        <AppText color={colors.text2} style={styles.flex}>
          {t('driver.myTrips.completedAt', { time: format.time(trip.completedAt), date: format.date(trip.completedAt) })}
          {trip.issueCount > 0 ? (
            <AppText variant="label" color={badgeTones.warning.fg}>
              {` · ${t('driver.myTrips.issues', { count: trip.issueCount })}`}
            </AppText>
          ) : null}
        </AppText>
      </View>
    )
  }

  const duration = trip.estimatedDurationSeconds === undefined ? undefined : durationText(trip.estimatedDurationSeconds, t)
  const at = trip.estimatedCompletionTime
  if (at === undefined && duration === undefined) return null
  const day = at === undefined ? undefined : format.date(at)
  const rest = [...(day === undefined || day === format.date(new Date()) ? [] : [day]), ...(duration === undefined ? [] : [duration])]

  return (
    <View style={styles.line}>
      <Clock color={colors.text3} size={18} strokeWidth={1.5} style={styles.icon} />
      <AppText color={colors.text2} style={styles.flex}>
        {at === undefined ? (
          t('driver.detail.duration', { dur: duration ?? '' })
        ) : (
          <>
            {`${t('driver.myTrips.etaDone')} `}
            <AppText variant="label" style={styles.tabular}>
              {format.time(at)}
            </AppText>
            {rest.length === 0 ? null : ` · ${rest.join(' · ')}`}
          </>
        )}
      </AppText>
    </View>
  )
}

/**
 * Việc cần biết của chuyến: kiện phải kiểm lại (cảnh báo, `Banner`), kho chưa xếp xong (một dòng có icon nhỏ, không khung).
 */
export function TripNotices({ trip }: { readonly trip: DriverTripRow }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const group = myTripGroup(trip)
  const preparing = group === 'preparing'
  const upcoming = group === 'upcoming' || trip.status === 'PLANNED'
  const departs = useDriverCapabilities().departFromList && trip.status === 'LOADING'
  const note = preparing ? t(departs ? 'driver.myTrips.departNote' : 'driver.myTrips.waitingLoading') : upcoming ? t('driver.myTrips.waitingLoading') : undefined

  return (
    <>
      {trip.recheck > 0 ? <Banner tone="danger">{t('driver.myTrips.recheck', { count: trip.recheck })}</Banner> : null}
      {note === undefined ? null : (
        <View style={styles.line}>
          <Clock color={colors.text3} size={18} strokeWidth={1.5} style={styles.icon} />
          <AppText color={colors.text2} style={styles.flex}>
            {note}
          </AppText>
        </View>
      )}
    </>
  )
}

const useStyles = createStyles(() => ({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  // Icon 18 canh giữa dòng chữ đầu (cao 24)
  icon: { marginTop: 3, flexShrink: 0 },
  flex: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
}))
