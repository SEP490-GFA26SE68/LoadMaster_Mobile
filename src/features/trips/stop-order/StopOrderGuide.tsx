import { ArrowUpDown, ListChecks, Waypoints, type LucideIcon } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { StopOrder } from './useStopOrder'

/** Thứ tự giao đã chốt, chưa chốt hay đang sắp dở. Chỉ khi thứ tự còn đổi được: chuyến đã sang kho thì trạng thái chuyến nói thay. */
export function StopOrderChip({ order }: { readonly order: StopOrder }) {
  const t = useT()
  if (!order.planning) return null
  if (order.changed) return <Chip tone="warning" label={t('stopOrder.status.unsaved')} />
  return <Chip tone={order.confirmed ? 'cyan' : 'warning'} label={t(order.confirmed ? 'stopOrder.status.confirmed' : 'stopOrder.status.open')} />
}

const WAYS = [
  { key: 'keep', icon: ListChecks },
  { key: 'arrange', icon: ArrowUpDown },
  { key: 'optimize', icon: Waypoints },
] as const satisfies readonly { key: string; icon: LucideIcon }[]

/**
 * Việc cần làm với thứ tự giao: chuyến chưa chốt thì nêu ba cách và cách đang chọn, chuyến đã chốt thì một câu nói sửa ở đâu. Người chỉ
 * xem chỉ được báo là thứ tự chưa chốt. Ba cách là lời hướng dẫn, thao tác nằm ở từng điểm giao, nút bên dưới và chân màn.
 */
export function StopOrderGuide({ order }: { readonly order: StopOrder }) {
  const t = useT()
  const styles = useStyles()
  const { colors } = useTheme()
  if (!order.planning || order.ids.length === 0) return null
  if (!order.editable) return order.confirmed ? null : <AppText color={colors.text2}>{t('stopOrder.viewOpen')}</AppText>
  if (order.confirmed) return order.changed || order.ids.length < 2 ? null : <AppText color={colors.text2}>{t('stopOrder.edit')}</AppText>
  const chosen = order.changed ? 'arrange' : 'keep'
  return (
    <View style={styles.guide}>
      <AppText color={colors.text2}>{t('stopOrder.intro')}</AppText>
      <View accessibilityLabel={t('stopOrder.waysLabel')} style={styles.guide}>
        {WAYS.map(({ key, icon: Icon }) => (
          <View key={key} style={styles.way}>
            <Icon color={key === chosen ? colors.primary : colors.text3} size={20} strokeWidth={1.75} />
            <View style={styles.text}>
              <View style={styles.title}>
                <AppText variant="label">{t(`stopOrder.ways.${key}.title`)}</AppText>
                {key === chosen ? <Chip tone="cyan" label={t('stopOrder.current')} /> : null}
              </View>
              <AppText color={colors.text2}>{t(`stopOrder.ways.${key}.body`)}</AppText>
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}

const useStyles = createStyles(() => ({
  guide: { gap: space[3] },
  way: { flexDirection: 'row', gap: space[2] },
  text: { flex: 1, gap: space[1] },
  title: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space[2], rowGap: space[1] },
}))
