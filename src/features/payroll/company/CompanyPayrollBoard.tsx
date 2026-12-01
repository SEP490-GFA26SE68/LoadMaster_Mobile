import { Award, CalendarOff, Clock, HandCoins, Package, Users, Weight, type LucideIcon } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, type BadgeTone } from '@/theme/tokens'

import { MetricTile, PayrollHero } from '../PayrollSummaryCard'
import { dispatcherPayrollTotals } from './company-dispatcher-payroll-model'
import { driverPayrollTotals } from './company-driver-payroll-model'
import type { CompanyPayrollBoard } from './company-payroll-sources'
import { payrollTotals } from './company-warehouse-payroll-model'
import type { PayrollGroup } from './payroll-groups'

type Tile = { readonly tone: BadgeTone; readonly icon: LucideIcon; readonly label: string; readonly value: string }

/** Tổng của một nhóm trong kỳ: tiền, số người và hai chỉ số của nhóm. */
export function CompanyPayrollTotals({ board, periodLabel }: { readonly board: CompanyPayrollBoard; readonly periodLabel: string }) {
  const { badgeTones } = useTheme()
  const t = useT()
  const { totalVnd, tiles } = useBoardTotals(board)
  return (
    <PayrollHero
      period={board.period}
      status={board.status}
      name=""
      totalLabel={t(`payroll.company.${board.group}.totalLabel`, { period: periodLabel })}
      draftNotice={t(`payroll.company.${board.group}.draftNotice`)}
      totalVnd={totalVnd}
      metrics={tiles.map(({ tone, icon: Icon, label, value }) => (
        <MetricTile key={label} tone={tone} icon={<Icon color={badgeTones[tone].fg} size={15} strokeWidth={1.75} />} label={label} value={value} />
      ))}
    />
  )
}

function useBoardTotals(board: CompanyPayrollBoard): { readonly totalVnd: number; readonly tiles: readonly Tile[] } {
  const t = useT()
  const format = useFormat()
  const people = (count: number): Tile => ({
    tone: 'azure',
    icon: Users,
    label: t(`payroll.company.${board.group}.totals.people`),
    value: format.integer(count),
  })
  switch (board.group) {
    case 'driver': {
      const totals = driverPayrollTotals(board.drivers)
      return {
        totalVnd: totals.totalSalaryVnd,
        tiles: [
          people(totals.people),
          { tone: 'warning', icon: Weight, label: t('payroll.company.driver.totals.totalKg'), value: format.weight(totals.totalKg) },
          { tone: 'success', icon: HandCoins, label: t('payroll.company.driver.totals.kgAmount'), value: format.currency(totals.kgAmountVnd) },
        ],
      }
    }
    case 'dispatcher': {
      const totals = dispatcherPayrollTotals(board.dispatchers)
      return {
        totalVnd: totals.totalSalaryVnd,
        tiles: [
          people(totals.people),
          { tone: 'warning', icon: Clock, label: t('payroll.company.dispatcher.totals.overtime'), value: format.currency(totals.overtimeAmountVnd) },
          { tone: 'success', icon: Award, label: t('payroll.company.dispatcher.totals.kpi'), value: format.currency(totals.kpiAmountVnd) },
        ],
      }
    }
    case 'warehouse': {
      const totals = payrollTotals(board.workers)
      return {
        totalVnd: totals.totalSalaryVnd,
        tiles: [
          people(totals.workers),
          { tone: 'success', icon: Package, label: t('payroll.company.warehouse.totals.packages'), value: format.integer(totals.loadedPackages) },
          { tone: 'warning', icon: Weight, label: t('payroll.company.warehouse.totals.loadedKg'), value: format.weight(totals.loadedKg) },
        ],
      }
    }
  }
}

type NotCalculatedProps = { readonly group: PayrollGroup; readonly periodLabel: string; readonly hasRate: boolean }

/** Kỳ chưa có bảng lương: nói bước kế tiếp — tính bảng lương, hay đặt mức lương trước khi công ty chưa có mức cho kỳ này. */
export function CompanyPayrollNotCalculated({ group, periodLabel, hasRate }: NotCalculatedProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  return (
    <Card style={styles.card}>
      <View style={styles.icon}>
        <CalendarOff color={colors.text3} size={28} strokeWidth={1.5} />
      </View>
      <Chip tone="neutral" label={t('payroll.status.UNCALCULATED')} />
      <AppText variant="heading" accessibilityRole="header" style={styles.centered}>
        {t('payroll.company.notCalculatedTitle', { period: periodLabel })}
      </AppText>
      <AppText color={colors.text2} style={styles.centered}>
        {t(hasRate ? `payroll.company.${group}.notCalculated` : `payroll.company.${group}.noRates`)}
      </AppText>
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  card: { alignItems: 'center', paddingVertical: space[6], gap: space[3] },
  icon: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { textAlign: 'center' },
}))
