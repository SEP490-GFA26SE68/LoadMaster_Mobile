import { Clock, Timer } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { SkyStat } from '@/components/SkyStat'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, type BadgeTone } from '@/theme/tokens'
import type { TripStatus } from '@/types/trip'

import type { DriverTripDetail } from '../driver-model'
import { durationText } from '../duration'

/**
 * Màu của chip trạng thái chuyến — như `TripStatusChip` (`@/components/TripStatus`), chép ở đây vì chip đó chưa có bản `onSky` cho dải trời.
 * Đổi màu ở đó thì đổi cả ở đây.
 */
const STATUS_TONE: Readonly<Record<TripStatus, BadgeTone>> = {
  DRAFT: 'neutral',
  PLANNED: 'cyan',
  LOADING: 'azure',
  IN_TRANSIT: 'azure',
  DELIVERED: 'success',
  CANCELLED: 'danger',
}

/**
 * Phần đầu của Chi tiết chuyến, đặt trên dải trời (`Screen hero`): chip trạng thái (và tiến độ kho khi đang xếp), tên tuyến, giờ xuất phát, các
 * ô số chính (`SkyStat`: điểm giao, kiện, khối lượng, quãng đường — ô nào nguồn không có thì bỏ) và thời gian dự kiến của tuyến.
 */
export function TripDetailHero({ detail }: { readonly detail: DriverTripDetail }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const { status, departureTime, totalWeightKg, totalDistanceMeters, totalDurationSeconds } = detail

  return (
    <View style={styles.hero}>
      <View style={styles.chips}>
        <Chip onSky tone={STATUS_TONE[status]} label={status === 'DRAFT' ? t('driver.myTrips.draftStatus') : t(`status.${status}`)} />
        {status === 'LOADING' ? (
          <Chip
            onSky
            tone="azure"
            label={detail.loadingCompleted ? t('status.sub.loaded') : t('status.sub.loading', { recorded: 0, total: detail.totalPackages })}
          />
        ) : null}
      </View>

      {detail.name === undefined || detail.name === '' ? null : (
        <AppText variant="title" color={colors.skyText}>
          {detail.name}
        </AppText>
      )}

      {departureTime === undefined ? null : (
        <View style={styles.line}>
          <Clock size={18} color={colors.skyText2} strokeWidth={1.5} style={styles.icon} />
          <AppText color={colors.skyText2} style={styles.flex}>
            {t('driver.detail.departure', { time: format.time(departureTime), date: format.date(departureTime) })}
          </AppText>
        </View>
      )}

      <View style={styles.stats}>
        <SkyStat label={t('driver.detail.stats.stops')} value={format.integer(detail.totalStops)} />
        <SkyStat label={t('driver.detail.stats.packages')} value={format.integer(detail.totalPackages)} />
        {totalWeightKg === undefined ? null : <SkyStat label={t('driver.detail.stats.weight')} value={format.weight(totalWeightKg)} />}
        {totalDistanceMeters === undefined ? null : (
          <SkyStat label={t('driver.detail.stats.distance')} value={`${format.lengthValue(totalDistanceMeters / 1000)} km`} />
        )}
      </View>

      {totalDurationSeconds === undefined ? null : (
        <View style={styles.line}>
          <Timer size={18} color={colors.skyText2} strokeWidth={1.5} style={styles.icon} />
          <AppText color={colors.skyText2} style={styles.flex}>
            {t('driver.detail.duration', { dur: durationText(totalDurationSeconds, t) })}
          </AppText>
        </View>
      )}
    </View>
  )
}

const useStyles = createStyles(() => ({
  hero: { gap: space[3] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 3, flexShrink: 0 },
  flex: { flex: 1 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
}))
