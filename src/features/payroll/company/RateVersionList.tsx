import { Award, Briefcase, PencilLine, Weight } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { colors, space } from '@/theme/tokens'

import { BreakdownRow } from '../PayrollBreakdownCard'
import { comparePayrollPeriod, payrollPeriodParts, type PayrollPeriodKey } from '../payroll-period'
import type { WarehousePayrollRate } from './company-warehouse-payroll-model'

type RateVersionListProps = {
  /** Mới nhất trước. */
  readonly rates: readonly WarehousePayrollRate[]
  readonly current: PayrollPeriodKey
  readonly onEdit: (rate: WarehousePayrollRate) => void
}

/** Các phiên bản mức lương đã lưu: phiên bản đang áp dụng là phiên bản mới nhất không quá tháng này. */
export function RateVersionList({ rates, current, onEdit }: RateVersionListProps) {
  const t = useT()
  const inForce = rates.find((rate) => comparePayrollPeriod(rate.period, current) <= 0)
  return (
    <>
      <AppText variant="heading" accessibilityRole="header">
        {t('payroll.company.rates.versions')}
      </AppText>
      {rates.length === 0 ? <AppText color={colors.text2}>{t('payroll.company.rates.versionsEmpty')}</AppText> : null}
      {rates.map((rate) => (
        <RateVersionCard
          key={rate.id}
          rate={rate}
          state={rate === inForce ? 'inForce' : comparePayrollPeriod(rate.period, current) > 0 ? 'upcoming' : 'past'}
          onEdit={() => onEdit(rate)}
        />
      ))}
    </>
  )
}

type RateVersionCardProps = {
  readonly rate: WarehousePayrollRate
  readonly state: 'inForce' | 'upcoming' | 'past'
  readonly onEdit: () => void
}

function RateVersionCard({ rate, state, onEdit }: RateVersionCardProps) {
  const t = useT()
  const format = useFormat()
  const month = t('payroll.period.label', payrollPeriodParts(rate.period))
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <AppText variant="heading" style={styles.flex}>
          {t('payroll.company.rates.versionFrom', { month })}
        </AppText>
        {state === 'past' ? null : <Chip tone={state === 'inForce' ? 'success' : 'azure'} label={t(`payroll.company.rates.${state}`)} />}
      </View>
      <BreakdownRow icon={Briefcase} tone="azure" label={t('payroll.company.rates.base')} amount={format.currency(rate.baseSalaryVnd)} />
      <BreakdownRow
        icon={Weight}
        tone="warning"
        label={t('payroll.company.rates.perKg')}
        amount={t('payroll.company.rates.perKgValue', { amount: format.currency(rate.rateVndPerKg) })}
      />
      <BreakdownRow
        icon={Award}
        tone="neutral"
        label={t('payroll.company.rates.kpi')}
        hint={
          rate.kpiTargetKg === null
            ? undefined
            : t('payroll.company.rates.kpiValue', { target: format.weight(rate.kpiTargetKg), bonus: format.currency(rate.kpiBonusVnd ?? 0) })
        }
        amount={rate.kpiTargetKg === null ? t('payroll.company.rates.kpiNone') : undefined}
      />
      {rate.periodStatus === 'LOCKED' ? (
        <AppText color={colors.text2}>{t('payroll.company.rates.versionLocked')}</AppText>
      ) : (
        <Button variant="secondary" icon={PencilLine} write onPress={onEdit}>
          {t('payroll.company.rates.edit', { month })}
        </Button>
      )}
    </Card>
  )
}

const styles = StyleSheet.create({
  card: { gap: space[3] },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  flex: { flexGrow: 1, flexShrink: 1 },
})
