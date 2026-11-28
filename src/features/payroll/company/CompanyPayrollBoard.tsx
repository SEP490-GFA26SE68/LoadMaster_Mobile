import { CalendarOff, Package, Users, Weight } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { badgeTones, colors, radius, space } from '@/theme/tokens'

import { MetricTile, PayrollHero } from '../PayrollSummaryCard'
import { payrollTotals, type WarehousePayrollPeriod } from './company-warehouse-payroll-model'

/** Tổng của công ty trong kỳ: tiền, số nhân viên kho, số kiện và khối lượng đã xếp. */
export function CompanyPayrollTotals({ board, periodLabel }: { readonly board: WarehousePayrollPeriod; readonly periodLabel: string }) {
  const t = useT()
  const format = useFormat()
  const totals = payrollTotals(board.workers)
  return (
    <PayrollHero
      period={board.period}
      status={board.status}
      name=""
      totalLabel={t('payroll.company.totalLabel', { period: periodLabel })}
      draftNotice={t('payroll.company.draftNotice')}
      totalVnd={totals.totalSalaryVnd}
      metrics={
        <>
          <MetricTile
            tone="azure"
            icon={<Users color={badgeTones.azure.fg} size={15} strokeWidth={1.75} />}
            label={t('payroll.company.totals.workers')}
            value={format.integer(totals.workers)}
          />
          <MetricTile
            tone="success"
            icon={<Package color={badgeTones.success.fg} size={15} strokeWidth={1.75} />}
            label={t('payroll.company.totals.packages')}
            value={format.integer(totals.loadedPackages)}
          />
          <MetricTile
            tone="warning"
            icon={<Weight color={badgeTones.warning.fg} size={15} strokeWidth={1.75} />}
            label={t('payroll.company.totals.loadedKg')}
            value={format.weight(totals.loadedKg)}
          />
        </>
      }
    />
  )
}

/** Kỳ chưa có bảng lương: nói bước kế tiếp — tính bảng lương, hay đặt mức lương trước khi công ty chưa có mức cho kỳ này. */
export function CompanyPayrollNotCalculated({ periodLabel, hasRate }: { readonly periodLabel: string; readonly hasRate: boolean }) {
  const t = useT()
  return (
    <Card style={styles.card}>
      <View style={styles.icon}>
        <CalendarOff color={colors.text3} size={28} strokeWidth={1.5} />
      </View>
      <Chip tone="neutral" label={t('payroll.status.UNCALCULATED')} />
      <AppText variant="heading" accessibilityRole="header" style={styles.centered}>
        {t('payroll.company.notCalculated.title', { period: periodLabel })}
      </AppText>
      <AppText color={colors.text2} style={styles.centered}>
        {t(hasRate ? 'payroll.company.notCalculated.description' : 'payroll.company.notCalculated.noRates')}
      </AppText>
    </Card>
  )
}

const styles = StyleSheet.create({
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
})
