import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { REQUIREMENT_STATUS_TONE } from '@/features/trips/detail/looks'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { receivedPercent, receivingState, type ReceivingRequirement } from './customers-model'

/**
 * Tiến độ nhận kiện của một yêu cầu giao: trạng thái, điểm giao, đã nhận trên dự kiến. Yêu cầu không ghi số dự kiến thì chỉ có số đã nhận,
 * không thanh tiến độ.
 */
export function RequirementProgress({ requirement }: { requirement: ReceivingRequirement }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const { id, destination, status, received, expected } = requirement
  const state = receivingState(requirement)
  const percent = receivedPercent(requirement)
  const name = t('warehouseCustomers.requirement', { id })

  return (
    <View style={styles.requirement}>
      <AppText variant="label" accessibilityRole="header" style={styles.number}>
        {name}
      </AppText>
      <View style={styles.row}>
        <Chip tone={REQUIREMENT_STATUS_TONE[status]} label={t(`warehouseCustomers.status.${status}`)} />
      </View>
      <AppText color={colors.text2}>{t('warehouseCustomers.destination', { address: destination })}</AppText>
      <View style={styles.row}>
        <AppText style={styles.number}>
          {expected === null
            ? t('warehouseCustomers.receivedCount', { count: received })
            : t('warehouseCustomers.packageCount', { received: format.integer(received), expected: format.integer(expected) })}
        </AppText>
        <AppText color={colors.text2}>
          {state.kind === 'remaining' || state.kind === 'exceeded'
            ? t(`warehouseCustomers.${state.kind}`, { count: state.count })
            : t(`warehouseCustomers.${state.kind}`)}
        </AppText>
      </View>
      {percent === null ? null : (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('warehouseCustomers.progress', { name })}
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={styles.track}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
      )}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  requirement: { gap: space[2], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  number: { fontVariant: ['tabular-nums'] },
  track: { height: 10, overflow: 'hidden', borderRadius: radius.pill, backgroundColor: colors.lineSoft },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primaryFill },
}))
