import { useRouter } from 'expo-router'
import { CalendarDays, TriangleAlert } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { TripStatusChip, TripSubStatusTag } from '@/components/TripStatus'
import { FigureRow } from '@/features/trips/FigureRow'
import { VehicleLine } from '@/features/trips/VehicleLine'
import { calendarDate } from '@/lib/calendar-date'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { loadingPath } from '../session-routes'
import type { WarehouseTripRow } from '../warehouse-trips'

/**
 * Một chuyến ở tab Kho (như `WarehouseTripCard` của web), cỡ điện thoại: mã chuyến (JetBrains Mono) cùng chip trạng thái và dòng phụ
 * (xuống hàng khi hết chỗ), tuyến là tiêu đề, xe và ngày chạy mỗi thứ một dòng có icon nhỏ (biển số mono), rồi số kiện · tiến độ trên một
 * hàng kẻ mảnh (không ô màu); thanh tiến độ khi đang soạn / xếp, và một nút 56 rộng hết thẻ theo nhóm: "Tiếp tục soạn / xếp (x/y)", "Bắt đầu soạn
 * hàng", "Xem chuyến đã xếp". Bản duyệt lỗi thời thì không có nút — một cảnh báo nói vì sao kho chưa xếp được, và chuyến vừa quay về thì
 * nói lý do, có phải dỡ ra không. Điều phối viên từ chối xác nhận tay mà kiện chưa được kiểm lại thì thẻ nhắc mở chuyến để kiểm lại.
 */
export function WarehouseTripCard({ row, primary }: { row: WarehouseTripRow; primary: boolean }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const progress = `${format.integer(row.recorded)}/${format.integer(row.total)}`
  const date = format.date(calendarDate(row.scheduledDate))
  const action =
    row.stage === 'loading'
      ? t(`warehouse.list.resume.${row.step}`, { done: format.integer(row.recorded), total: format.integer(row.total) })
      : row.stage === 'loaded'
        ? t('warehouse.list.openLoaded')
        : t('warehouse.list.start')

  return (
    <Card>
      <View style={styles.head}>
        <AppText variant="label" font="mono" accessibilityRole="header" style={styles.code}>
          {row.id}
        </AppText>
        <TripStatusChip status={row.status} />
        {row.sub === null ? null : <TripSubStatusTag sub={row.sub} />}
        {row.manualSub === null ? null : <TripSubStatusTag sub={row.manualSub} />}
      </View>
      <AppText variant="heading">{row.name}</AppText>
      {/* Xe không còn trong kho thì là mã xe */}
      <VehicleLine name={row.vehicleName} />
      <View accessible accessibilityLabel={`${t('warehouse.list.date')}: ${date}`} style={styles.line}>
        <CalendarDays color={colors.text3} size={16} strokeWidth={1.75} style={styles.icon} />
        <AppText color={colors.text2} style={styles.code}>
          {date}
        </AppText>
      </View>

      <FigureRow
        figures={[
          { key: 'packages', label: t('warehouse.list.packages'), value: format.integer(row.total) },
          { key: 'progress', label: t('warehouse.list.progress'), value: progress, plain: true },
        ]}
      />
      {row.damaged > 0 ? (
        <AppText variant="label" color={badgeTones.warning.fg}>
          {t('warehouse.list.damaged', { count: row.damaged })}
        </AppText>
      ) : null}

      {row.stage === 'loading' ? <ProgressMeter row={row} /> : null}
      {row.recheck > 0 ? <Warning tone="danger">{t('warehouse.list.recheck', { count: row.recheck })}</Warning> : null}
      {row.stage === 'stale' ? (
        <Warning tone="warning">
          {row.replan === undefined ? t('warehouse.list.stale') : t(`warehouse.replan.${row.replan.reason}`, { tripId: row.id })}
          {row.replan?.unload ? ` ${t('warehouse.replan.unload')}` : ''}
        </Warning>
      ) : (
        <Button
          variant={primary ? 'primary' : 'secondary'}
          accessibilityLabel={t('warehouseTrips.openLabel', { action, tripId: row.id })}
          onPress={() => router.push(loadingPath(row.id))}>
          {action}
        </Button>
      )}
    </Card>
  )
}

/**
 * Thanh tiến độ của chuyến đang ở kho: kiện đã xong ở bước hiện tại (đã soạn, hoặc đã có kết quả xếp) trên tổng kiện của phương án. Phần
 * trăm hiện cạnh thanh chỉ để nhìn — thanh mang tên và giá trị cho trình đọc màn hình.
 */
function ProgressMeter({ row }: { row: WarehouseTripRow }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const percent = row.total === 0 ? 0 : Math.round((row.recorded / row.total) * 100)
  return (
    <View style={styles.meter}>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('warehouse.list.progressLabel', { tripId: row.id })}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      <AppText variant="label" color={colors.text2} style={styles.percent} accessibilityElementsHidden importantForAccessibility="no">
        {`${format.integer(percent)}%`}
      </AppText>
    </View>
  )
}

/**
 * Cảnh báo của thẻ: icon cảnh báo kèm câu trên nền tint của tông — ô tô nền chỉ dành cho cảnh báo; màu chỉ nhấn, chữ nói đủ. Thẻ bản máy
 * chủ dùng lại.
 */
export function Warning({ tone, children }: { tone: 'warning' | 'danger'; children: ReactNode }) {
  const { badgeTones } = useTheme()
  const styles = useStyles()
  const { bg, fg, border } = badgeTones[tone]
  return (
    <View style={[styles.box, { backgroundColor: bg, borderColor: border }]}>
      <TriangleAlert color={fg} size={20} strokeWidth={1.5} style={styles.boxIcon} />
      <AppText variant="label" color={fg} style={styles.boxText}>
        {children}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space[3], rowGap: space[2] },
  code: { fontVariant: ['tabular-nums'] },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 4 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  track: { flex: 1, height: 8, overflow: 'hidden', borderRadius: radius.pill, backgroundColor: colors.lineSoft },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primaryFill },
  percent: { minWidth: 48, textAlign: 'right', fontVariant: ['tabular-nums'] },
  box: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2], paddingHorizontal: space[3], paddingVertical: space[2], borderRadius: radius.md, borderWidth: 1 },
  boxIcon: { marginTop: 2 },
  boxText: { flex: 1 },
}))
