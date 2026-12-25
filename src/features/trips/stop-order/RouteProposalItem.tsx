import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { RouteTotals } from './RouteTotals'
import type { RouteProposal } from './stop-order-model'

type RouteProposalItemProps = {
  readonly proposal: RouteProposal
  readonly nameOf: (id: string) => string
  /** Người xem duyệt được tuyến của chuyến này. */
  readonly editable: boolean
  readonly disabled: boolean
  readonly onApprove: () => void
}

/** Một đề xuất tuyến: theo đuổi điều gì, dài bao xa, mấy điểm trễ hạn và giao theo thứ tự nào. */
export function RouteProposalItem({ proposal, nameOf, editable, disabled, onApprove }: RouteProposalItemProps) {
  const t = useT()
  const styles = useStyles()
  const { colors } = useTheme()
  const { label, objective, lateStopCount, stopIds, approved } = proposal
  return (
    <View style={styles.item}>
      <View style={styles.line}>
        <AppText variant="label">{t('trips.routePlans.candidate', { label })}</AppText>
        {approved ? <Chip tone="cyan" label={t('trips.routePlans.approved')} /> : null}
        {lateStopCount === undefined || lateStopCount === 0 ? null : <Chip tone="danger" label={t('trips.routePlans.missed', { count: lateStopCount })} />}
      </View>
      {objective === null ? null : <AppText color={colors.text2}>{t(`stopOrder.goals.${objective}`)}</AppText>}
      <RouteTotals figures={proposal} />
      <AppText color={colors.text2}>{`${t('trips.routePlans.stops')}: ${stopIds.map(nameOf).join(' → ')}`}</AppText>
      {approved || !editable ? null : (
        <Button variant="secondary" write disabled={disabled} onPress={onApprove}>
          {t('stopOrder.dialog.approve', { label })}
        </Button>
      )}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  item: { gap: space[1], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space[2], rowGap: space[1] },
}))
