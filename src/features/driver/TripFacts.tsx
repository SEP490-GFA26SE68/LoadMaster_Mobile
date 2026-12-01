import { Calendar, MapPin, Package, Route, Truck, Weight } from 'lucide-react-native'
import { useWindowDimensions, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { calendarDate } from '@/lib/calendar-date'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { DriverTripRow } from './driver-model'
import { LeftFact, RightMetric } from './TripCardFacts'

/** Ngày chạy `YYYY-MM-DD` là ngày lịch; giờ xuất phát ISO giữ nguyên. */
function dayOf(value: string): Date | string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? calendarDate(value) : value
}

/** Hai cột của thẻ: trái = lịch trình và xe, phải = số kiện / khối lượng / quãng đường. */
export function TripFacts({ trip }: { readonly trip: DriverTripRow }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const { width } = useWindowDimensions()
  const compact = width < 520
  const distanceText =
    trip.totalDistanceMeters !== undefined ? `${format.lengthValue(trip.totalDistanceMeters / 1000)} km` : undefined
  const hasRightMetrics =
    trip.packageCount !== undefined || trip.totalWeightKg !== undefined || distanceText !== undefined

  return (
    <View style={styles.columns}>
      <View style={styles.leftCol}>
        {trip.date !== undefined ? (
          <LeftFact
            icon={Calendar}
            iconColor={colors.primary}
            label={t('driver.myTrips.labels.plannedDate')}
            value={format.date(dayOf(trip.date))}
          />
        ) : null}

        <LeftFact
          icon={MapPin}
          iconColor={badgeTones.azure.fg}
          label={t('driver.myTrips.labels.totalStops')}
          value={t('driver.myTrips.stops', { count: trip.stopCount })}
          valueColor={badgeTones.azure.fg}
        />

        {trip.vehicleName !== '' ? (
          <View style={styles.leftFactRow}>
            <Truck size={15} color={badgeTones.cyan.fg} strokeWidth={1.75} style={styles.factIcon} />
            <View style={styles.leftFactText}>
              <AppText color={colors.text3} variant="meta">
                {t('driver.myTrips.labels.vehiclePlate')}:{' '}
              </AppText>
              <View style={styles.platePill}>
                <AppText variant="meta" color={badgeTones.cyan.fg} style={styles.plateText}>
                  {trip.vehicleName}
                </AppText>
              </View>
            </View>
          </View>
        ) : null}
      </View>

      {hasRightMetrics ? (
        <View style={[styles.rightCol, compact && styles.rightColCompact]}>
          {trip.packageCount !== undefined ? (
            <RightMetric
              icon={Package}
              tone="cyan"
              compact={compact}
              label={t('driver.myTrips.labels.totalPackages')}
              value={t('driver.myTrips.packages', { count: trip.packageCount })}
            />
          ) : null}

          {trip.totalWeightKg !== undefined ? (
            <RightMetric
              icon={Weight}
              tone="warning"
              compact={compact}
              label={t('driver.myTrips.labels.totalWeight')}
              value={format.weight(trip.totalWeightKg)}
            />
          ) : null}

          {distanceText !== undefined ? (
            <RightMetric
              icon={Route}
              tone="success"
              compact={compact}
              label={t('driver.myTrips.labels.totalDistance')}
              value={distanceText}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ badgeTones }) => ({
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space[2],
  },
  leftCol: {
    flex: 1,
    minWidth: 0,
    gap: space[2],
  },
  leftFactRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[2],
  },
  factIcon: {
    marginTop: 3,
    flexShrink: 0,
  },
  leftFactText: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  // Tên xe dài hơn cột thì xuống dòng trong ô, không đè lên ba ô số bên phải
  platePill: {
    maxWidth: '100%',
    flexShrink: 1,
    paddingHorizontal: space[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: badgeTones.cyan.bg,
    borderWidth: 1,
    borderColor: badgeTones.cyan.border,
  },
  plateText: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  rightCol: {
    minWidth: 185,
    flexShrink: 0,
    gap: space[1],
    alignItems: 'stretch',
  },
  rightColCompact: {
    minWidth: 0,
    width: 132,
  },
}))
