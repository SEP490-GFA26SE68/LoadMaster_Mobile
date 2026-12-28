import { MapPinOff } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { StopOrder } from './useStopOrder'

type Place = { readonly lat?: number; readonly lng?: number }

type NoRouteNoticeProps = {
  readonly order: StopOrder
  readonly stops: readonly (Place & { readonly name: string })[]
  /** Nơi xuất phát của chuyến; chuyến không có thì cũng là một lý do chưa tính được đường. */
  readonly depot: Place | null | undefined
}

/**
 * Chuyến đã chốt thứ tự mà chưa có tuyến: nói thẳng là chưa có quãng đường và giờ đến, vì sao, và việc xếp hàng vẫn làm được. Đây là một
 * trạng thái bình thường của chuyến nên không phải lời báo lỗi. Không thay số thiếu bằng 0 hay dấu gạch.
 */
export function NoRouteNotice({ order, stops, depot }: NoRouteNoticeProps) {
  const t = useT()
  const styles = useStyles()
  const { colors } = useTheme()
  const { editable, notices } = order
  const missing = stops.filter(lacksPlace)
  const depotMissing = depot === null || depot === undefined || lacksPlace(depot)
  const service = notices.includes('ROUTE_SERVICE_UNAVAILABLE')
  const other = notices.includes('OTHER') || (missing.length === 0 && !depotMissing && !service)
  const lines = [
    ...(missing.length === 0
      ? []
      : [t(editable ? 'stopOrder.noRoute.missing' : 'stopOrder.noRoute.missingView', { count: missing.length, names: missing.map((stop) => stop.name).join(', ') })]),
    ...(depotMissing ? [t(editable ? 'stopOrder.noRoute.depot' : 'stopOrder.noRoute.depotView')] : []),
    ...(editable && service ? [t('stopOrder.noRoute.service')] : []),
    ...(editable && other ? [t('stopOrder.noRoute.other')] : []),
    ...(editable ? [t('stopOrder.noRoute.saved')] : []),
  ]
  return (
    <View style={styles.box}>
      <MapPinOff color={colors.text2} size={20} strokeWidth={1.75} />
      <View style={styles.body}>
        <AppText variant="label">{t('stopOrder.noRoute.title')}</AppText>
        {lines.map((line) => (
          <AppText key={line} color={colors.text2}>
            {line}
          </AppText>
        ))}
      </View>
    </View>
  )
}

function lacksPlace(place: Place): boolean {
  return place.lat === undefined || place.lng === undefined
}

const useStyles = createStyles(({ colors }) => ({
  box: { flexDirection: 'row', gap: space[2], padding: space[3], borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  body: { flex: 1, gap: space[1] },
}))
