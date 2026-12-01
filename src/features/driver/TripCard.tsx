import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { TripStatusChip, TripSubStatusTag } from '@/components/TripStatus'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space, type BadgeTone } from '@/theme/tokens'

import type { DriverTripRow } from './driver-model'
import { driverTripDetailPath } from './trip-paths'
import { useStartDeliveryMutation } from './useDriverQueries'
import { TripActionMenu } from './TripActionMenu'
import { CompletionStrip, TripNotices } from './TripCardNotices'
import { TripFacts } from './TripFacts'

function cardAccentOf(trip: DriverTripRow): BadgeTone {
  if (trip.status === 'IN_TRANSIT') return 'azure'
  if (trip.status === 'DELIVERED') return 'success'
  if (trip.status === 'LOADING') return trip.sub?.kind === 'loaded' ? 'cyan' : 'warning'
  return 'neutral'
}

/**
 * Một chuyến ở "Chuyến của tôi" hoặc "Lịch sử giao hàng":
 * Bố cục 2 cột gọn gàng, nhấn màu các thông tin quan trọng:
 * - Cột trái: Ngày chạy theo kế hoạch, Tổng số điểm dừng, Biển số xe tải.
 * - Cột phải: Số lượng kiện, Tổng khối lượng kiện, Tổng quãng đường.
 * - Dải nhấn cuối thẻ: Thời gian dự kiến hoàn thành (hoặc Hoàn thành lúc với chuyến đã giao).
 */
export function TripCard({ trip }: { readonly trip: DriverTripRow; readonly primary?: boolean }) {
  const { colors, badgeTones } = useTheme()
  const t = useT()
  const router = useRouter()
  const start = useStartDeliveryMutation(trip.id)
  const accent = badgeTones[cardAccentOf(trip)]

  return (
    <Card style={[styles.card, { borderLeftColor: accent.fg }]}>
      {start.isError ? (
        <Banner tone="danger" onDismiss={() => start.reset()}>
          {dataErrorMessage(start.error, t)}
        </Banner>
      ) : null}

      <View style={styles.head}>
        <View style={styles.headLeft}>
          <AppText variant="label" style={styles.code}>
            {trip.code}
          </AppText>
          {trip.status === 'DRAFT' ? (
            <Chip tone="neutral" label={t('driver.myTrips.draftStatus')} />
          ) : (
            <TripStatusChip status={trip.status} />
          )}
          {trip.sub === null ? null : <TripSubStatusTag sub={trip.sub} />}
          {trip.manualSub === null ? null : <TripSubStatusTag sub={trip.manualSub} />}
        </View>
        <TripActionMenu
          trip={trip}
          onOpenDetail={() => router.push(driverTripDetailPath(trip.id))}
          start={start}
        />
      </View>

      {trip.name === undefined ? null : <AppText variant="heading">{trip.name}</AppText>}

      <TripFacts trip={trip} />
      <CompletionStrip trip={trip} />

      {trip.status === 'IN_TRANSIT' && trip.currentStop !== undefined ? (
        <AppText variant="label" color={colors.primary}>
          {t('driver.myTrips.atStop', { number: trip.currentStop, total: trip.stopCount })}
        </AppText>
      ) : null}

      <TripNotices trip={trip} />
    </Card>
  )
}

const styles = StyleSheet.create({
  card: {
    borderLeftWidth: 4,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: space[3],
    rowGap: space[2],
  },
  headLeft: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[2],
  },
  code: {
    fontVariant: ['tabular-nums'],
  },
})
