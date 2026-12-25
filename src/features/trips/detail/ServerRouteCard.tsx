import { Clock, Navigation, type LucideIcon } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { DepotMark, RouteNode } from '@/components/RouteNode'
import { StopDot } from '@/components/StopDot'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, type BadgeTone } from '@/theme/tokens'

import { arrangedStops, type ArrangedStop } from '../stop-order/arranged-stops'
import { MoveButtons } from '../stop-order/MoveButtons'
import { NoRouteNotice } from '../stop-order/NoRouteNotice'
import { RouteTotals } from '../stop-order/RouteTotals'
import { StopOrderActions } from '../stop-order/StopOrderActions'
import { StopOrderChip, StopOrderGuide } from '../stop-order/StopOrderGuide'
import type { StopOrder } from '../stop-order/useStopOrder'
import { useActiveRoute } from '../stop-order/useStopOrderQueries'
import type { ServerTripDetail, ServerTripStop } from '../trips-model'

/** Trạng thái điểm của máy chủ bằng chữ kèm màu: chưa đến xám, xe đang ở điểm xanh lam (đang chạy), đã giao xong xanh lá. */
const STATUS_TONE: Readonly<Record<ServerTripStop['status'], BadgeTone>> = { PENDING: 'neutral', ARRIVED: 'azure', COMPLETED: 'success' }

/**
 * Điểm giao của chuyến đọc từ máy chủ (thẻ "Điểm giao" của `BackendTripDetailPage` web, xếp dọc cho điện thoại): kho xuất phát rồi các điểm
 * theo thứ tự đi — số điểm trên màu định danh, tên, địa chỉ, trạng thái bằng chữ, giờ đến kế hoạch và giờ xe đã đến, hạn giao. Giờ đến là
 * của máy chủ, không mang MOCK RESULT. Máy chủ không trả kiện của từng điểm nên không có số kiện, khối lượng. Các mốc nối nhau bằng đường
 * mảnh (`RouteNode`). Chuyến còn Nháp hoặc Đã lập kế hoạch thì đây cũng là chỗ điều phối viên sắp thứ tự giao; đang sắp dở thì ẩn quãng
 * đường và giờ đến vì chúng thuộc thứ tự cũ. Chuyến không có tuyến là bình thường: nói vì sao, không ghi số nào thay.
 */
export function ServerRouteCard({ detail, order }: { readonly detail: ServerTripDetail; readonly order: StopOrder }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const { depot, status } = detail
  const stops = arrangedStops(detail.stops, order.ids)
  const route = useActiveRoute(order.tripId, status === 'PLANNED' || status === 'LOADING')
  const noRoute = order.confirmed && route.data === null
  const movable = order.editable && stops.length > 1
  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header">
          {t(order.planning ? 'stopOrder.title' : 'trips.backend.stops')}
        </AppText>
        <View style={styles.line}>
          <StopOrderChip order={order} />
          <AppText color={colors.text3}>{t('trips.backend.stopCount', { count: stops.length })}</AppText>
        </View>
      </View>
      {stops.length === 0 ? <AppText color={colors.text3}>{t(order.editable ? 'stopOrder.noStops' : 'trips.backend.noStops')}</AppText> : null}
      <StopOrderGuide order={order} />
      {order.changed ? null : route.data ? <RouteTotals figures={route.data} /> : null}
      {noRoute && !order.changed ? <NoRouteNotice order={order} stops={stops} depot={depot} /> : null}
      {route.isError && route.data === undefined ? <Banner tone="warning">{dataErrorMessage(route.error, t)}</Banner> : null}
      <View accessibilityLabel={t('trips.backend.stopsLabel')}>
        {depot === null ? null : (
          <RouteNode
            accessible
            accessibilityLabel={[t('trips.backend.origin'), depot.name, depot.address].filter(Boolean).join(', ')}
            last={stops.length === 0}
            mark={<DepotMark />}>
            <AppText variant="label">{t('trips.backend.origin')}</AppText>
            {depot.name ? <AppText color={colors.text2}>{depot.name}</AppText> : null}
            {depot.address ? <AppText color={colors.text3}>{depot.address}</AppText> : null}
          </RouteNode>
        )}
        {stops.map((stop, index) => (
          <View key={stop.id} style={styles.stop}>
            <StopRow stop={stop} total={stops.length} last={index === stops.length - 1} arranging={order.changed} />
            {movable ? (
              <MoveButtons
                name={stop.name}
                first={index === 0}
                last={index === stops.length - 1}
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

type StopRowProps = {
  readonly stop: ArrangedStop<ServerTripStop>
  readonly total: number
  readonly last: boolean
  /** Đang sắp dở: giờ đến dự kiến là của thứ tự cũ nên không hiện. */
  readonly arranging: boolean
}

function StopRow({ stop, total, last, arranging }: StopRowProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const at = (iso: string) => ({ time: format.time(iso), date: format.dayMonth(iso) })
  const status = t(`trips.backend.stopStatuses.${stop.status}`)
  const times: { key: string; icon: LucideIcon; text: string }[] = [
    ...(stop.actualArrival === undefined ? [] : [{ key: 'actual', icon: Navigation, text: t('officeServer.trips.actualArrival', at(stop.actualArrival)) }]),
    ...(stop.plannedArrival === undefined || arranging ? [] : [{ key: 'planned', icon: Navigation, text: t('officeServer.trips.plannedArrival', at(stop.plannedArrival)) }]),
    ...(stop.deadline === undefined ? [] : [{ key: 'deadline', icon: Clock, text: t('trips.route.deadline', at(stop.deadline)) }]),
  ]
  const was = stop.was === undefined ? null : t('stopOrder.was', { number: stop.was })
  const spoken = [
    t('officeServer.trips.stop', { number: stop.number, total, name: stop.name }),
    ...(was === null ? [] : [was]),
    ...(stop.address && stop.address !== stop.name ? [stop.address] : []),
    status,
    ...times.map((item) => item.text),
  ].join(', ')
  return (
    <RouteNode accessible accessibilityLabel={spoken} last={last} mark={<StopDot number={stop.number} />} style={styles.node}>
      <AppText variant="label">{stop.name}</AppText>
      {was === null ? null : <AppText color={colors.text2}>{was}</AppText>}
      {stop.address && stop.address !== stop.name ? <AppText color={colors.text3}>{stop.address}</AppText> : null}
      <View style={styles.line}>
        <Chip tone={STATUS_TONE[stop.status]} label={status} />
      </View>
      {times.map(({ key, icon: Icon, text }) => (
        <View key={key} style={styles.time}>
          <View style={styles.timeIcon}>
            <Icon color={colors.text3} size={16} strokeWidth={1.75} />
          </View>
          <AppText color={colors.text2} style={styles.number}>
            {text}
          </AppText>
        </View>
      ))}
    </RouteNode>
  )
}

const useStyles = createStyles(() => ({
  header: { gap: space[1] },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space[2], rowGap: space[1] },
  // Chữ xuống dòng trong phần của nó, icon đứng cạnh dòng đầu: hai nút dời lấy bớt chỗ nên câu giờ đến không còn vừa một dòng ở 360 px
  time: { flexDirection: 'row', alignItems: 'flex-start', columnGap: space[2] },
  timeIcon: { height: 24, justifyContent: 'center' },
  number: { flex: 1, fontVariant: ['tabular-nums'] },
  // Hàng của một điểm: nội dung chiếm phần còn lại, hai nút dời đứng bên phải
  stop: { flexDirection: 'row', columnGap: space[2] },
  node: { flex: 1 },
}))
