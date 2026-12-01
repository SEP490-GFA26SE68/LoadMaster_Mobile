import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { percentText } from '../payroll-number'
import { PayrollLineList } from '../PayrollTripList'
import type { DriverPayrollTrip } from './company-driver-payroll-model'

/** Các chuyến tạo ra lương của một tài xế, quản lý công ty xem: phần của tài xế trong chuyến, hai khối lượng và từng khoản tiền. */
export function CompanyDriverTripList({ trips }: { readonly trips: readonly DriverPayrollTrip[] }) {
  const t = useT()
  return (
    <PayrollLineList
      trips={trips}
      keyOf={(trip) => trip.tripId}
      renderLine={(trip) => <TripRow trip={trip} />}
      empty={t('payroll.company.driver.tripsEmpty')}
    />
  )
}

function TripRow({ trip }: { readonly trip: DriverPayrollTrip }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <AppText variant="label" style={styles.label}>
          {trip.tripCode}
        </AppText>
        <AppText color={colors.text3}>{t('payroll.company.driver.trip.share', { percent: percentText(format, trip.sharePercent) })}</AppText>
      </View>
      <AppText color={colors.text2}>{t('payroll.company.driver.trip.planKg', { kg: format.weight(trip.planKg) })}</AppText>
      <AppText color={colors.text2}>{t('payroll.company.driver.trip.driverKg', { kg: format.weight(trip.allocatedKg) })}</AppText>
      <AmountLine label={t('payroll.company.driver.trip.commission')} amount={format.currency(trip.kgAmountVnd)} />
      {trip.handlingAmountVnd === undefined || trip.handlingAmountVnd === 0 ? null : (
        <AmountLine label={t('payroll.company.driver.trip.handling')} amount={format.currency(trip.handlingAmountVnd)} />
      )}
      <AmountLine label={t('payroll.company.driver.trip.total')} amount={format.currency(trip.totalAmountVnd)} strong />
    </View>
  )
}

function AmountLine({ label, amount, strong = false }: { readonly label: string; readonly amount: string; readonly strong?: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const variant = strong ? 'label' : 'body'
  return (
    <View style={styles.line}>
      <AppText variant={variant} color={strong ? colors.text : colors.text2} style={styles.label}>
        {label}
      </AppText>
      <AppText variant={variant} color={strong ? colors.primary : colors.text} style={styles.tabular}>
        {amount}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ colors, badgeTones }) => ({
  row: {
    gap: space[1],
    padding: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    borderLeftWidth: 4,
    borderLeftColor: badgeTones.cyan.fg,
    backgroundColor: colors.bg,
  },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space[2] },
  label: { flexShrink: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
}))
