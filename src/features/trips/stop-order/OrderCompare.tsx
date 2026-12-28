import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { StopDot } from '@/components/StopDot'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { orderChanges } from '../stop-order-draft'

type OrderCompareProps = {
  readonly before: readonly string[]
  readonly after: readonly string[]
  readonly nameOf: (id: string) => string
}

/**
 * Thứ tự giao đang có và thứ tự mới, mỗi lượt giao một dòng, để người chốt thấy điểm nào đổi chỗ trước khi phương án xếp hàng bị bỏ. Điểm
 * đổi chỗ nói bằng chữ (lượt cũ của nó), không chỉ bằng màu.
 */
export function OrderCompare({ before, after, nameOf }: OrderCompareProps) {
  const t = useT()
  const styles = useStyles()
  const { colors } = useTheme()
  const name = (id: string | null) => (id === null ? '' : nameOf(id))
  return (
    <View accessibilityLabel={t('stopOrder.dialog.compare')} style={styles.table}>
      <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.turn} />
        <AppText variant="meta" color={colors.text2} style={styles.cell}>
          {t('stopOrder.dialog.before')}
        </AppText>
        <AppText variant="meta" color={colors.text2} style={styles.cell}>
          {t('stopOrder.dialog.after')}
        </AppText>
      </View>
      {orderChanges(before, after).map((change) => {
        const was = change.previous === null ? null : t('stopOrder.was', { number: change.previous })
        const note = change.moved ? (was === null ? t('stopOrder.dialog.added') : t('stopOrder.dialog.moved', { was })) : null
        const spoken = [
          `${t('stopOrder.dialog.turn')} ${change.number}`,
          `${t('stopOrder.dialog.before')}: ${name(change.before)}`,
          `${t('stopOrder.dialog.after')}: ${name(change.after)}`,
          ...(note === null ? [] : [note]),
        ]
        return (
          <View key={change.number} accessible accessibilityLabel={spoken.join('. ')} style={[styles.row, styles.line, change.moved ? styles.moved : null]}>
            <View style={styles.turn}>
              <StopDot number={change.number} />
            </View>
            <AppText color={colors.text2} style={styles.cell}>
              {name(change.before)}
            </AppText>
            <View style={styles.cell}>
              <AppText variant={change.moved ? 'label' : undefined}>{name(change.after)}</AppText>
              {was !== null && change.moved ? <AppText color={colors.text2}>{was}</AppText> : null}
            </View>
          </View>
        )
      })}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  table: { gap: space[1] },
  row: { flexDirection: 'row', columnGap: space[2], paddingHorizontal: space[2] },
  line: { paddingVertical: space[2], borderRadius: radius.md },
  moved: { backgroundColor: colors.primaryBg },
  turn: { width: 28, alignItems: 'center' },
  cell: { flex: 1 },
}))
