import { View } from 'react-native'

import { Amount } from '@/components/Amount'
import { AppText } from '@/components/AppText'
import { StopDot } from '@/components/StopDot'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripRow } from './driver-model'

/** Quá chừng này điểm thì chuỗi điểm chỉ còn số trên màu (tên không đủ chỗ trên điện thoại); tên vẫn ở tên đọc của chuỗi. */
const MAX_NAMED_STOPS = 4

/** Vòng nền quanh số điểm, cắt đường nối giữa hai điểm. */
const DOT_RING = 3

/**
 * Chuỗi điểm giao của thẻ chuyến: số điểm trên màu định danh (`StopDot`) nối bằng đường mảnh, tên điểm dưới số. Chỉ khi nguồn có danh sách
 * điểm (chuyến đang vận chuyển, xếp xong chờ xuất phát) — không có thì không vẽ gì. Cả chuỗi là một phần tử cho trình đọc màn hình.
 */
export function TripStopChain({ trip }: { readonly trip: DriverTripRow }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const { stops } = trip
  if (stops.length === 0) return null
  const named = stops.length <= MAX_NAMED_STOPS
  const edge = `${50 / stops.length}%` as const
  const spoken = `${t('driver.myTrips.stopsLabel', { tripId: trip.code })}: ${stops
    .map((stop) => [t('common.stop', { number: stop.number }), stop.name, ...(stop.done ? [t('driver.stopList.state.done')] : [])].join(' '))
    .join(', ')}`

  return (
    <View accessible accessibilityLabel={spoken} style={styles.chain}>
      {stops.length > 1 ? <View style={[styles.rail, { left: edge, right: edge }]} /> : null}
      {stops.map((stop) => (
        <View key={stop.number} style={styles.stop}>
          <View style={styles.ring}>
            <StopDot number={stop.number} />
          </View>
          {named ? (
            <AppText color={stop.done ? colors.text3 : colors.text2} numberOfLines={2} style={styles.name}>
              {stop.name}
            </AppText>
          ) : null}
        </View>
      ))}
    </View>
  )
}

type Metric = { readonly key: string; readonly value: string; readonly label: string; readonly spoken: string }

/**
 * Hàng số của thẻ chuyến: kiện │ khối lượng │ quãng đường trên một hàng kẻ mảnh tràn hết bề ngang thẻ — số `Amount` cùng màu chữ, nhãn ngắn
 * nhạt dưới số, không ô màu. Chỉ số nào nguồn không có thì bỏ ô đó; không còn ô nào thì không có hàng. `ruled`: còn dòng phía dưới (giờ dự
 * kiến, thông báo) thì kẻ thêm đường dưới.
 */
export function TripMetrics({ trip, ruled }: { readonly trip: DriverTripRow; readonly ruled: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const { packageCount, totalWeightKg, totalDistanceMeters } = trip
  const metrics: Metric[] = [
    ...(packageCount === undefined
      ? []
      : [
          {
            key: 'packages',
            value: format.integer(packageCount),
            label: t('driver.myTrips.metrics.packages', { count: packageCount }),
            spoken: `${t('driver.myTrips.labels.totalPackages')}: ${t('driver.myTrips.packages', { count: packageCount })}`,
          },
        ]),
    ...(totalWeightKg === undefined
      ? []
      : [
          {
            key: 'weight',
            value: format.weight(totalWeightKg),
            label: t('driver.myTrips.metrics.weight'),
            spoken: `${t('driver.myTrips.labels.totalWeight')}: ${format.weight(totalWeightKg)}`,
          },
        ]),
    ...(totalDistanceMeters === undefined
      ? []
      : [
          {
            key: 'distance',
            value: `${format.lengthValue(totalDistanceMeters / 1000)} km`,
            label: t('driver.myTrips.metrics.distance'),
            spoken: `${t('driver.myTrips.labels.totalDistance')}: ${format.lengthValue(totalDistanceMeters / 1000)} km`,
          },
        ]),
  ]
  if (metrics.length === 0) return null

  return (
    <View style={[styles.metrics, ruled && styles.ruled]}>
      {metrics.map((metric, index) => (
        <View key={metric.key} accessible accessibilityLabel={metric.spoken} style={[styles.metric, index > 0 && styles.divided]}>
          <Amount value={metric.value} variant="heading" unitColor={colors.text3} fit />
          <AppText color={colors.text3}>{metric.label}</AppText>
        </View>
      ))}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  chain: { flexDirection: 'row', paddingTop: space[1] },
  // Đường nối đi qua tâm số điểm đầu tới tâm số điểm cuối: số 32 cộng vòng nền 3 mỗi phía
  rail: { position: 'absolute', top: space[1] + DOT_RING + 15, height: 2, backgroundColor: colors.border },
  stop: { flex: 1, alignItems: 'center', gap: space[1] },
  ring: { padding: DOT_RING, borderRadius: 999, backgroundColor: colors.bg },
  name: { textAlign: 'center' },
  // Tràn ra lề trong của thẻ (16) để đường kẻ chạy hết bề ngang thẻ
  metrics: { flexDirection: 'row', marginHorizontal: -space[4], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  ruled: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  metric: { flex: 1, minWidth: 0, gap: 2, paddingVertical: space[3], paddingHorizontal: space[3] },
  divided: { borderLeftWidth: 1, borderLeftColor: colors.lineSoft },
}))
