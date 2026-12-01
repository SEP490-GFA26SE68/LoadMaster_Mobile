import { PencilLine } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { comparePayrollPeriod, payrollPeriodParts, type PayrollPeriodKey } from '../payroll-period'
import type { CompanyPayrollRate } from './company-payroll-sources'
import type { PayrollGroup } from './payroll-groups'
import { RateVersionRows } from './RateVersionRows'

type RateVersionListProps = {
  readonly group: PayrollGroup
  /** Mới nhất trước. */
  readonly rates: readonly CompanyPayrollRate[]
  readonly current: PayrollPeriodKey
  readonly onEdit: (rate: CompanyPayrollRate) => void
}

/** Các phiên bản mức lương đã lưu: phiên bản đang áp dụng là phiên bản mới nhất không quá tháng này. */
export function RateVersionList({ group, rates, current, onEdit }: RateVersionListProps) {
  const { colors } = useTheme()
  const t = useT()
  const inForce = rates.find((rate) => comparePayrollPeriod(rate.period, current) <= 0)
  return (
    <>
      <AppText variant="heading" accessibilityRole="header">
        {t('payroll.company.rates.versions')}
      </AppText>
      {rates.length === 0 ? <AppText color={colors.text2}>{t(`payroll.company.${group}.versionsEmpty`)}</AppText> : null}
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
  readonly rate: CompanyPayrollRate
  readonly state: 'inForce' | 'upcoming' | 'past'
  readonly onEdit: () => void
}

function RateVersionCard({ rate, state, onEdit }: RateVersionCardProps) {
  const { colors } = useTheme()
  const t = useT()
  const month = t('payroll.period.label', payrollPeriodParts(rate.period))
  // Máy chủ khoá phiên bản của tháng đã chốt với tài xế và kho; phiên bản của điều phối vẫn sửa được.
  const locked = rate.group !== 'dispatcher' && rate.periodStatus === 'LOCKED'
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <AppText variant="heading" style={styles.flex}>
          {t('payroll.company.rates.versionFrom', { month })}
        </AppText>
        {state === 'past' ? null : <Chip tone={state === 'inForce' ? 'success' : 'azure'} label={t(`payroll.company.rates.${state}`)} />}
      </View>
      <RateVersionRows rate={rate} />
      {locked ? (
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
