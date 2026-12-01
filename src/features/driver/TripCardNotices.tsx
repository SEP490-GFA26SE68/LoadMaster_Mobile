import { CircleCheck, Clock, TriangleAlert } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { DriverTripRow } from './driver-model'
import { durationText } from './duration'
import { myTripGroup } from './my-trips'
import { useDriverCapabilities } from './useDriverQueries'

/** Giờ dự kiến xong của chuyến chưa giao, hoặc lúc hoàn thành của chuyến đã giao. */
export function CompletionStrip({ trip }: { readonly trip: DriverTripRow }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()

  if (trip.status === 'DELIVERED') {
    if (trip.completedAt === undefined) return null
    return (
      <View style={[styles.highlightStrip, styles.successStrip]}>
        <CircleCheck color={badgeTones.success.fg} size={16} strokeWidth={1.75} style={styles.stripIcon} />
        <AppText variant="meta" color={badgeTones.success.fg} style={styles.boxText}>
          {t('driver.myTrips.completedAt', { time: format.time(trip.completedAt), date: format.date(trip.completedAt) })}
          {trip.issueCount > 0 ? (
            <AppText variant="meta" color={badgeTones.warning.fg}>
              {' · '}
              {t('driver.myTrips.issues', { count: trip.issueCount })}
            </AppText>
          ) : null}
        </AppText>
      </View>
    )
  }

  const duration = trip.estimatedDurationSeconds === undefined ? undefined : durationText(trip.estimatedDurationSeconds, t)
  const time =
    trip.estimatedCompletionTime === undefined
      ? undefined
      : `${format.time(trip.estimatedCompletionTime)} · ${format.date(trip.estimatedCompletionTime)}`
  const completionText = time === undefined || duration === undefined ? (time ?? duration) : `${time} (${duration})`
  if (completionText === undefined) return null

  return (
    <View style={[styles.highlightStrip, styles.azureStrip]}>
      <Clock color={badgeTones.azure.fg} size={16} strokeWidth={1.75} style={styles.stripIcon} />
      <View style={styles.stripText}>
        <AppText variant="meta" color={colors.text2}>
          {t('driver.myTrips.labels.estimatedCompletion')}:{' '}
        </AppText>
        <AppText variant="label" color={badgeTones.azure.fg} style={styles.tabularValue}>
          {completionText}
        </AppText>
      </View>
    </View>
  )
}

/** Việc cần biết của chuyến: kiện phải dỡ lại, kho chưa xếp xong. */
export function TripNotices({ trip }: { readonly trip: DriverTripRow }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const group = myTripGroup(trip)
  const preparing = group === 'preparing'
  const upcoming = group === 'upcoming' || trip.status === 'PLANNED'
  const departs = useDriverCapabilities().departFromList && trip.status === 'LOADING'

  return (
    <>
      {trip.recheck > 0 ? (
        <View style={[styles.box, styles.danger]}>
          <TriangleAlert color={badgeTones.danger.fg} size={20} strokeWidth={1.5} style={styles.boxIcon} />
          <AppText variant="label" color={badgeTones.danger.fg} style={styles.boxText}>
            {t('driver.myTrips.recheck', { count: trip.recheck })}
          </AppText>
        </View>
      ) : null}

      {preparing ? (
        <View style={[styles.box, styles.neutral]}>
          <Clock color={colors.text2} size={20} strokeWidth={1.5} style={styles.boxIcon} />
          <AppText color={colors.text2} style={styles.boxText}>
            {t(departs ? 'driver.myTrips.departNote' : 'driver.myTrips.waitingLoading')}
          </AppText>
        </View>
      ) : null}

      {upcoming ? (
        <View style={[styles.box, styles.neutral]}>
          <Clock color={colors.text2} size={20} strokeWidth={1.5} style={styles.boxIcon} />
          <AppText color={colors.text2} style={styles.boxText}>
            {t('driver.myTrips.waitingLoading')}
          </AppText>
        </View>
      ) : null}
    </>
  )
}

const useStyles = createStyles(({ colors, badgeTones }) => ({
  tabularValue: {
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  highlightStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.md,
    borderWidth: 1,
  },
  azureStrip: {
    backgroundColor: badgeTones.azure.bg,
    borderColor: badgeTones.azure.border,
  },
  successStrip: {
    backgroundColor: badgeTones.success.bg,
    borderColor: badgeTones.success.border,
  },
  stripIcon: {
    flexShrink: 0,
  },
  stripText: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[2],
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.md,
    borderWidth: 1,
  },
  danger: {
    backgroundColor: badgeTones.danger.bg,
    borderColor: badgeTones.danger.border,
  },
  neutral: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  boxIcon: {
    marginTop: 2,
  },
  boxText: {
    flex: 1,
  },
}))
