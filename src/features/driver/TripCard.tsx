import { useRouter } from 'expo-router'
import { Navigation } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { TripStatusChip, TripSubStatusTag } from '@/components/TripStatus'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripRow } from './driver-model'
import { driverTripDetailPath } from './trip-paths'
import { useStartDeliveryMutation } from './useDriverQueries'
import { TripActionMenu } from './TripActionMenu'
import { TripMetrics, TripStopChain } from './TripCardFacts'
import { CompletionLine, completionShown, noticesShown, TripNotices } from './TripCardNotices'
import { TripFacts } from './TripFacts'

/**
 * Một chuyến ở "Chuyến của tôi" hoặc "Lịch sử giao hàng" (hướng B): thẻ nào cũng như nhau — không dải màu, trạng thái nằm ở chip có chữ.
 * Từ trên xuống: mã chuyến JetBrains Mono và nút tuỳ chọn; chip trạng thái; tên tuyến; xe (biển số mono) và ngày chạy; chuỗi điểm giao màu
 * + số khi nguồn có danh sách điểm; hàng số kiện │ khối lượng │ quãng đường kẻ mảnh; một dòng giờ dự kiến (hay lúc hoàn thành) có icon.
 */
export function TripCard({ trip }: { readonly trip: DriverTripRow; readonly primary?: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const router = useRouter()
  const start = useStartDeliveryMutation(trip.id)
  const atStop = trip.status === 'IN_TRANSIT' && trip.currentStop !== undefined

  return (
    <Card>
      {start.isError ? (
        <Banner tone="danger" onDismiss={() => start.reset()}>
          {dataErrorMessage(start.error, t)}
        </Banner>
      ) : null}

      <View style={styles.head}>
        <AppText variant="label" font="mono" style={styles.code}>
          {trip.code}
        </AppText>
        <TripActionMenu trip={trip} onOpenDetail={() => router.push(driverTripDetailPath(trip.id))} start={start} />
      </View>

      <View style={styles.chips}>
        {trip.status === 'DRAFT' ? <Chip tone="neutral" label={t('driver.myTrips.draftStatus')} /> : <TripStatusChip status={trip.status} />}
        {trip.sub === null ? null : <TripSubStatusTag sub={trip.sub} />}
        {trip.manualSub === null ? null : <TripSubStatusTag sub={trip.manualSub} />}
      </View>

      {trip.name === undefined ? null : <AppText variant="heading">{trip.name}</AppText>}

      <TripFacts trip={trip} />
      <TripStopChain trip={trip} />
      <TripMetrics trip={trip} ruled={completionShown(trip) || atStop || noticesShown(trip)} />
      <CompletionLine trip={trip} />

      {atStop ? (
        <View style={styles.line}>
          <Navigation color={colors.primary} size={18} strokeWidth={1.5} style={styles.icon} />
          <AppText variant="label" style={styles.flex}>
            {t('driver.myTrips.atStop', { number: trip.currentStop ?? 0, total: trip.stopCount })}
          </AppText>
        </View>
      ) : null}

      <TripNotices trip={trip} />
    </Card>
  )
}

const useStyles = createStyles(() => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] },
  code: { flexShrink: 1, fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2], marginTop: -space[1] },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 3, flexShrink: 0 },
  flex: { flex: 1 },
}))
