import { Calendar, Truck } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { splitVehicleName } from '@/features/trips/trip-list'
import { calendarDate } from '@/lib/calendar-date'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripRow } from './driver-model'

/** Ngày chạy `YYYY-MM-DD` là ngày lịch; giờ xuất phát ISO giữ nguyên. */
function dayOf(value: string): Date | string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? calendarDate(value) : value
}

/**
 * Xe và ngày chạy của thẻ chuyến: mỗi thứ một dòng có icon nhỏ, không ô màu. Biển số viết JetBrains Mono kèm tên xe ("51C-284.19 · Isuzu
 * NQR 550"); nguồn chỉ có biển số (máy chủ) thì chỉ biển số. Thẻ không vẽ được chuỗi điểm giao (nguồn không có danh sách điểm) thì dòng
 * ngày chạy kèm số điểm.
 */
export function TripFacts({ trip }: { readonly trip: DriverTripRow }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const { model, plate } = splitVehicleName(trip.vehicleName)
  const stopCount = trip.stops.length === 0 ? t('driver.myTrips.stops', { count: trip.stopCount }) : undefined
  const date = trip.date === undefined ? undefined : format.date(dayOf(trip.date))
  const dateSpoken = [
    ...(date === undefined ? [] : [`${t('driver.myTrips.labels.plannedDate')}: ${date}`]),
    ...(stopCount === undefined ? [] : [`${t('driver.myTrips.labels.totalStops')}: ${stopCount}`]),
  ].join(', ')

  return (
    <View style={styles.facts}>
      {trip.vehicleName === '' ? null : (
        <View style={styles.line} accessible accessibilityLabel={`${t('driver.myTrips.labels.vehiclePlate')}: ${trip.vehicleName}`}>
          <Truck color={colors.text3} size={18} strokeWidth={1.5} />
          {/* Tên xe không theo dạng "Tên · biển số" thì không có biển số: viết chữ thường, không mono */}
          {plate === '' ? (
            <AppText color={colors.text2}>{trip.vehicleName}</AppText>
          ) : (
            <AppText font="mono" style={styles.code}>
              {plate}
            </AppText>
          )}
          {plate === '' ? null : (
            <AppText color={colors.text2} numberOfLines={1} style={styles.shrink}>
              {`· ${model}`}
            </AppText>
          )}
        </View>
      )}

      {dateSpoken === '' ? null : (
        <View style={styles.line} accessible accessibilityLabel={dateSpoken}>
          <Calendar color={colors.text3} size={18} strokeWidth={1.5} />
          {date === undefined ? null : <AppText color={colors.text2}>{date}</AppText>}
          {stopCount === undefined ? null : <AppText color={colors.text2}>{date === undefined ? stopCount : `· ${stopCount}`}</AppText>}
        </View>
      )}
    </View>
  )
}

const useStyles = createStyles(() => ({
  facts: { gap: space[1] },
  line: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  code: { fontVariant: ['tabular-nums'] },
  shrink: { flexShrink: 1 },
}))
