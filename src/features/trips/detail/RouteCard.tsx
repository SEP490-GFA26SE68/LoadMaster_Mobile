import { Clock } from 'lucide-react-native'
import { useMemo } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip, MockResultTag } from '@/components/Chip'
import { DepotMark, RouteNode } from '@/components/RouteNode'
import { useCan } from '@/features/auth/AuthProvider'
import { useFormat, useT } from '@/lib/i18n'
import { vnClock, type TripEta } from '@/lib/mock-db'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { arrangedStops } from '../stop-order/arranged-stops'
import { MoveButtons } from '../stop-order/MoveButtons'
import { NoRouteNotice } from '../stop-order/NoRouteNotice'
import { StopOrderActions } from '../stop-order/StopOrderActions'
import { StopOrderChip, StopOrderGuide } from '../stop-order/StopOrderGuide'
import type { StopOrder } from '../stop-order/useStopOrder'
import { routeProgress, type RouteProgress } from '../trip-detail'
import { stopRows } from '../trip-summary'
import type { FullTripDetail } from '../trips-model'
import { durationLabel, stopStates } from './route-view'
import { StopItem } from './StopItem'

/**
 * Sơ đồ tuyến của Chi tiết chuyến (như `TripRouteCard` + `RoutePlanBar` + `RouteDiagram` của web, xếp dọc cho điện thoại): kho xuất phát
 * rồi các điểm theo thứ tự đi. Xe chưa rời kho: đầu thẻ là thanh tuyến — tuyến đã tối ưu thì **MOCK RESULT**, quãng đường · thời gian,
 * giờ nghỉ bắt buộc, số điểm trễ hạn và câu nói giờ đến là ước lượng; mỗi điểm có giờ đến dự kiến và mức hạn (`getTripEta`). Xe đã rời
 * kho: đầu thẻ là số tổng hợp của việc giao (điểm đã giao, kiện đã dỡ, sự cố, giờ xuất phát), mỗi điểm có trạng thái giao; giờ đến tính
 * từ vị trí xe nằm ở màn Giám sát chuyến. Không bản đồ. Chuyến còn Nháp hoặc Đã lập kế hoạch thì điều phối viên giữ hoặc sắp lại thứ tự
 * giao ngay trên các điểm này; đang sắp dở thì ẩn quãng đường và giờ đến vì chúng thuộc thứ tự cũ.
 */
export function RouteCard({ detail, order }: { readonly detail: FullTripDetail; readonly order: StopOrder }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const can = useCan()
  const { trip, eta } = detail
  const stops = useMemo(() => stopRows(trip.stops, trip.packages), [trip.stops, trip.packages])
  const { delivery } = trip
  const departed = delivery !== undefined && (trip.phase === 'delivering' || trip.phase === 'completed')
  const progress = useMemo(() => (departed && delivery ? routeProgress(stops, delivery) : null), [departed, delivery, stops])
  const states = progress && delivery ? stopStates(stops, delivery, progress) : null
  // Xe chưa rời kho: giờ đến của tuyến đã tối ưu. Đã rời kho: chỉ còn tiến độ giao thật
  const etas = useMemo(() => new Map((departed ? [] : (eta?.stops ?? [])).map((stop) => [stop.stopId, stop])), [departed, eta])
  const planning = trip.phase === 'planning'
  const arranged = arrangedStops(stops, order.ids)
  // Xe đã rời kho thì đầu thẻ là tiến độ giao; chuyến đã huỷ không còn cần tuyến
  const noRoute = order.confirmed && eta === null && !departed && trip.phase !== 'cancelled'
  const movable = order.editable && stops.length > 1

  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header">
          {t(planning ? 'stopOrder.title' : 'trips.route.title')}
        </AppText>
        <View style={styles.line}>
          <StopOrderChip order={order} />
          <AppText color={colors.text3}>{t('trips.route.count', { count: stops.length })}</AppText>
        </View>
      </View>
      <StopOrderGuide order={order} />
      {progress ? <DeliverySummary progress={progress} /> : null}
      {progress || order.changed || eta === null ? null : <PlanBar eta={eta} />}
      {noRoute && !order.changed ? <NoRouteNotice order={order} stops={trip.stops} depot={trip.depot} /> : null}
      {stops.length === 0 ? <AppText color={colors.text3}>{t('stopOrder.noStops')}</AppText> : null}
      {progress && trip.phase === 'delivering' && can('monitoring.view') ? <AppText color={colors.text3}>{t('companyTrips.detail.liveEta')}</AppText> : null}
      <View>
        <DepotRow name={trip.depot.name} departedAt={progress?.departedAt} departure={vnClock(new Date(trip.departureAt))} last={stops.length === 0} />
        {arranged.map((stop, index) => (
          <View key={stop.id} style={styles.stop}>
            <StopItem
              stop={stop}
              was={stop.was}
              total={arranged.length}
              last={index === arranged.length - 1}
              state={states?.[index]}
              eta={order.changed ? undefined : etas.get(stop.id)}
              missingCoordinates={planning && (stop.lat === undefined || stop.lng === undefined)}
            />
            {movable ? (
              <MoveButtons
                name={stop.name}
                first={index === 0}
                last={index === arranged.length - 1}
                disabled={order.busy}
                onMove={(delta) => order.move(stop.id, delta)}
              />
            ) : null}
          </View>
        ))}
      </View>
      <StopOrderActions order={order} noRoute={noRoute} />
    </Card>
  )
}

/** Thanh tuyến khi xe chưa rời kho: quãng đường và thời gian của tuyến (số của mock). Chuyến chưa có tuyến thì không có thanh này. */
function PlanBar({ eta }: { eta: TripEta }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const late = eta.missedStopIds.length
  return (
    <View style={styles.plan}>
      {eta.isMockResult ? (
        <View style={styles.line}>
          <MockResultTag />
        </View>
      ) : null}
      <AppText color={colors.text2} style={styles.number}>
        {t('trips.routePlan.summary', { km: format.decimal(eta.totalKm), duration: durationLabel(eta.totalMinutes, t, format) })}
      </AppText>
      {eta.restCount ? (
        <AppText color={colors.text3} style={styles.number}>
          {t('trips.routePlan.rests', { count: eta.restCount, duration: durationLabel(eta.restMinutes ?? 0, t, format) })}
        </AppText>
      ) : null}
      {late > 0 ? <Chip tone="danger" label={t('trips.routePlan.late', { count: late })} /> : null}
      <AppText color={colors.text3}>{t('trips.routePlan.basis')}</AppText>
    </View>
  )
}

/**
 * Số tổng hợp của việc giao (như đầu sơ đồ tuyến của web khi chuyến đang giao / đã giao): mỗi số một dòng "nhãn — giá trị", các dòng ngăn
 * bằng đường mảnh, không ô nền. Số cùng màu chữ — điểm đã giao hết hay số sự cố không tô màu.
 */
function DeliverySummary({ progress }: { progress: RouteProgress }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const n = format.integer
  const { stops, packages, issues, departedAt, completedAt } = progress
  const ratio = (done: number, total: number) => t('trips.route.summary.ratio', { done: n(done), total: n(total) })
  const items: { key: string; label: string; value: string }[] = [
    { key: 'stops', label: t('trips.route.summary.stops'), value: `${ratio(stops.done, stops.total)} ${t('trips.route.summary.stopsUnit')}` },
    { key: 'packages', label: t('trips.route.summary.packages'), value: `${ratio(packages.done, packages.total)} ${t('trips.route.summary.packagesUnit')}` },
    { key: 'issues', label: t('trips.route.summary.issues'), value: n(issues) },
    completedAt
      ? { key: 'window', label: t('trips.route.summary.window'), value: t('trips.route.summary.windowValue', { from: format.time(departedAt), to: format.time(completedAt) }) }
      : { key: 'departed', label: t('trips.route.summary.departed'), value: format.time(departedAt) },
  ]
  return (
    <View>
      {items.map((item) => (
        <View key={item.key} accessible accessibilityLabel={`${item.label}: ${item.value}`} style={styles.summaryItem}>
          <AppText color={colors.text3} style={styles.summaryLabel}>
            {item.label}
          </AppText>
          <AppText variant="label" style={styles.summaryValue}>
            {item.value}
          </AppText>
        </View>
      ))}
    </View>
  )
}

/** Kho xuất phát ở đầu tuyến: tên kho và giờ xuất phát — giờ xe đã rời kho, hoặc giờ dự kiến (giờ Việt Nam). */
function DepotRow({ name, departedAt, departure, last }: { name: string; departedAt: string | undefined; departure: string; last: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const time = departedAt ? t('trips.route.departed', { time: format.time(departedAt) }) : t('trips.route.plannedDeparture', { time: departure })
  return (
    <RouteNode accessible accessibilityLabel={[t('trips.route.depot'), name, time].join(', ')} last={last} mark={<DepotMark />}>
      <AppText variant="label">{t('trips.route.depot')}</AppText>
      <AppText color={colors.text3}>{name}</AppText>
      <View style={styles.line}>
        <Clock color={colors.text3} size={16} strokeWidth={1.75} />
        <AppText color={colors.text2} style={styles.number}>
          {time}
        </AppText>
      </View>
    </RouteNode>
  )
}

const useStyles = createStyles(({ colors }) => ({
  header: { gap: space[1] },
  // Hàng của một điểm: nội dung chiếm phần còn lại, hai nút dời đứng bên phải
  stop: { flexDirection: 'row', columnGap: space[2] },
  plan: { gap: space[1], paddingVertical: space[3], borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.lineSoft },
  summaryItem: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    columnGap: space[3],
    paddingVertical: space[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  summaryLabel: { flexShrink: 1 },
  summaryValue: { fontVariant: ['tabular-nums'] },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space[2], rowGap: space[1] },
  number: { fontVariant: ['tabular-nums'] },
}))
