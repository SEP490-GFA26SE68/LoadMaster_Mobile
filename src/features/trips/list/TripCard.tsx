import { useRouter } from 'expo-router'
import { ChevronRight, UserRound } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { TripStatusChip, TripSubStatusTag } from '@/components/TripStatus'
import { calendarDate } from '@/lib/calendar-date'
import { useFormat, useT, type TFunction } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space } from '@/theme/tokens'
import type { TripSubStatus } from '@/types/trip'

import { FigureRow } from '@/components/FigureRow'
import type { TripRow } from '../trip-list'
import { tripDetailPath } from '../trip-routes'
import { VehicleLine } from '@/components/VehicleLine'

/** Chữ của dòng phụ, như `TripSubStatusTag` vẽ — để ghép vào tên đọc của thẻ. */
function subLabel(sub: TripSubStatus, t: TFunction): string {
  if (sub.kind === 'staging' || sub.kind === 'loading') return t(`status.sub.${sub.kind}`, { recorded: sub.recorded, total: sub.total })
  if (sub.kind === 'manualPending') return t('status.sub.manualPending', { count: sub.count })
  return t(`status.sub.${sub.kind}`)
}

/**
 * Một chuyến ở tab Chuyến hàng (một dòng của bảng chuyến trên web), cỡ điện thoại: mã chuyến (JetBrains Mono) cùng chip trạng thái và
 * các dòng phụ (phương án / tiến độ kho, điểm trễ hạn hoặc xác nhận tay chờ duyệt) xuống hàng khi hết chỗ; tên chuyến là tiêu đề; số điểm
 * và các điểm theo thứ tự đi; xe (biển số mono) và tài xế mỗi thứ một dòng có icon nhỏ; số kiện và ngày chạy trên một hàng kẻ mảnh. Không
 * dải màu, không ô màu. Cả thẻ là một nút mở chi tiết chuyến; tên đọc của nút gồm đủ các ý trên.
 */
export function TripCard({ row }: { row: TripRow }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const subs = [row.sub, row.extraSub].filter((sub): sub is TripSubStatus => sub !== null)
  const stops = t('trips.list.stopsShort', { count: row.stopCount })
  // Máy chủ không trả tên các điểm: chỉ còn số điểm
  const route = row.stopCount === 0 ? null : row.route === '' ? stops : t('trips.list.routeLine', { stops, route: row.route })
  // Chuyến của máy chủ chưa có giờ xuất phát thì chưa có ngày chạy
  const date = row.scheduledDate === '' ? t('officeServer.trips.noDeparture') : format.date(calendarDate(row.scheduledDate))
  const packages = format.integer(row.packageCount)
  // Xe không còn trong kho thì là mã xe, như bản web; chuyến của máy chủ chưa gán xe thì nói vậy
  const noVehicle = row.vehicleName === '' && row.vehicleId === ''
  const vehicle = row.vehicleName !== '' ? row.vehicleName : row.vehicleId !== '' ? row.vehicleId : t('officeServer.trips.noVehicle')
  const fact = (label: string, value: string) => t('trips.list.chip', { label, value })
  const spoken = [
    row.id,
    row.name,
    t(`status.${row.status}`),
    ...subs.map((sub) => subLabel(sub, t)),
    ...(route === null ? [] : [route]),
    fact(t('trips.list.date'), date),
    fact(t('trips.list.packages'), packages),
    fact(t('trips.list.vehicle'), vehicle),
    row.driverName === null ? t('trips.list.unassignedDriver') : fact(t('trips.list.driver'), row.driverName),
  ].join(', ')

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint={t('companyTrips.list.openHint')}
      onPress={() => router.push(tripDetailPath(row.id))}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.body}>
        <View style={styles.head}>
          <AppText variant="label" font="mono" style={styles.code}>
            {row.id}
          </AppText>
          <TripStatusChip status={row.status} />
          {subs.map((sub) => (
            <TripSubStatusTag key={sub.kind} sub={sub} />
          ))}
        </View>
        <AppText variant="heading">{row.name}</AppText>
        {route === null ? null : (
          <AppText color={colors.text2} numberOfLines={2}>
            {route}
          </AppText>
        )}
        <VehicleLine name={vehicle} muted={noVehicle} />
        <View style={styles.line}>
          <UserRound color={colors.text3} size={16} strokeWidth={1.75} style={styles.icon} />
          <AppText color={row.driverName === null ? colors.text3 : colors.text2} style={styles.flex}>
            {row.driverName ?? t('trips.list.unassigned')}
          </AppText>
        </View>
        <FigureRow
          figures={[
            { key: 'packages', label: t('trips.list.packages'), value: packages },
            { key: 'date', label: t('trips.list.date'), value: date, plain: true },
          ]}
        />
      </View>
      <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
    </Pressable>
  )
}

const useStyles = createStyles(({ colors }) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...shadow.card,
  },
  pressed: { backgroundColor: colors.surface, borderColor: colors.lineStrong },
  body: { flex: 1, minWidth: 0, gap: space[2] },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space[3], rowGap: space[2], marginBottom: space[1] },
  code: { fontVariant: ['tabular-nums'] },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 4 },
  flex: { flex: 1, minWidth: 0 },
}))
