import { Award, Boxes, Briefcase, Clock, HandCoins, Weight } from 'lucide-react-native'

import { useFormat, useT } from '@/lib/i18n'

import { BreakdownRow } from '../PayrollBreakdownCard'
import { decimalText, percentText } from '../payroll-number'
import type { CompanyPayrollRate } from './company-payroll-sources'

/** Các số của một phiên bản mức lương, theo nhóm. */
export function RateVersionRows({ rate }: { readonly rate: CompanyPayrollRate }) {
  const t = useT()
  const format = useFormat()
  return (
    <>
      <BreakdownRow icon={Briefcase} tone="azure" label={t('payroll.company.rates.base')} amount={format.currency(rate.baseSalaryVnd)} />
      {rate.group === 'dispatcher' ? <DispatcherRows rate={rate} /> : <WeightRows rate={rate} />}
    </>
  )
}

type DriverOrWarehouseRate = Exclude<CompanyPayrollRate, { readonly group: 'dispatcher' }>

function WeightRows({ rate }: { readonly rate: DriverOrWarehouseRate }) {
  const t = useT()
  const format = useFormat()
  const perKg = (amount: number) => t('payroll.company.rates.perKgValue', { amount: format.currency(amount) })
  return (
    <>
      <BreakdownRow icon={Weight} tone="warning" label={t(`payroll.company.${rate.group}.rateRows.perKg`)} amount={perKg(rate.rateVndPerKg)} />
      {rate.group === 'driver' ? (
        <>
          <BreakdownRow
            icon={HandCoins}
            tone="success"
            label={t('payroll.company.driver.rateRows.commission')}
            amount={percentText(format, rate.commissionPercent)}
          />
          <BreakdownRow
            icon={Boxes}
            tone="azure"
            label={t('payroll.company.driver.rateRows.handling')}
            hint={t('payroll.company.driver.rateRows.handlingShare', { percent: percentText(format, rate.handlingDriverPercent) })}
            amount={perKg(rate.handlingFeeVndPerKg)}
          />
        </>
      ) : null}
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
    </>
  )
}

function DispatcherRows({ rate }: { readonly rate: Extract<CompanyPayrollRate, { readonly group: 'dispatcher' }> }) {
  const t = useT()
  const format = useFormat()
  return (
    <>
      <BreakdownRow
        icon={Clock}
        tone="warning"
        label={t('payroll.company.dispatcher.rateRows.overtime')}
        hint={t('payroll.company.dispatcher.rateRows.overtimeHint', {
          hours: decimalText(format, rate.overtimeHoursPerDay),
          days: format.integer(rate.overtimeDaysPerMonth),
        })}
        amount={t('payroll.company.dispatcher.rateRows.overtimeValue', { amount: format.currency(rate.overtimeVndPerHour) })}
      />
      <BreakdownRow
        icon={Award}
        tone="neutral"
        label={t('payroll.company.dispatcher.rateRows.kpi')}
        amount={rate.kpiAmountVnd === 0 ? t('payroll.company.rates.kpiNone') : format.currency(rate.kpiAmountVnd)}
      />
    </>
  )
}
