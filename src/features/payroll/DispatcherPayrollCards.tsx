import { useShareColors } from '@/components/ShareBar'
import { SkyStat } from '@/components/SkyStat'
import { useFormat, useT } from '@/lib/i18n'

import type { CalculatedDispatcherPayroll } from './company/company-dispatcher-payroll-model'
import { decimalText } from './payroll-number'
import { BreakdownRow, PayrollBreakdownShell } from './PayrollBreakdownCard'
import { PayrollDraftNotice, PayrollSkyHero } from './PayrollSummaryCard'

type DispatcherPayrollCardsProps = {
  readonly statement: CalculatedDispatcherPayroll
  /** Câu của bản nháp khi người xem là quản lý công ty; vắng là câu dành cho chính người nhận lương. */
  readonly draftNotice?: string
}

/** Tổng lương tháng của một điều phối viên trên dải trời (`hero` của `Screen`): ngày tăng ca, KPI. */
export function DispatcherPayrollHero({ statement }: { readonly statement: CalculatedDispatcherPayroll }) {
  const t = useT()
  const format = useFormat()
  const kpiAchieved = statement.kpiAmountVnd > 0
  return (
    <PayrollSkyHero
      period={statement.period}
      status={statement.status}
      name={statement.dispatcherName}
      totalVnd={statement.totalSalaryVnd}
      stats={
        <>
          <SkyStat testID="payroll-metric" label={t('payroll.company.dispatcher.line.days')} value={format.integer(statement.overtimeDays)} />
          <SkyStat
            testID="payroll-metric"
            label={t('payroll.company.dispatcher.line.kpi')}
            value={t(kpiAchieved ? 'payroll.company.dispatcher.line.achieved' : 'payroll.company.dispatcher.line.notAchieved')}
          />
        </>
      }
    />
  )
}

/** Phần nội dung của phiếu lương điều phối viên (dưới tổng trên dải trời): dải bản nháp và từng khoản. */
export function DispatcherPayrollCards({ statement, draftNotice }: DispatcherPayrollCardsProps) {
  const t = useT()
  const format = useFormat()
  const [baseColor, overtimeColor, kpiColor] = useShareColors([statement.baseSalaryVnd, statement.overtimeAmountVnd, statement.kpiAmountVnd])
  return (
    <>
      <PayrollDraftNotice status={statement.status} notice={draftNotice} />
      <PayrollBreakdownShell
        totalVnd={statement.totalSalaryVnd}
        shares={[
          { value: statement.baseSalaryVnd, color: baseColor },
          { value: statement.overtimeAmountVnd, color: overtimeColor },
          { value: statement.kpiAmountVnd, color: kpiColor },
        ]}>
        <BreakdownRow label={t('payroll.breakdown.baseSalary')} amount={format.currency(statement.baseSalaryVnd)} swatch={baseColor} />
        <BreakdownRow
          label={t('payroll.company.dispatcher.statement.overtime')}
          hint={t('payroll.company.dispatcher.statement.overtimeFormula', {
            rate: format.currency(statement.overtimeVndPerHour),
            hours: decimalText(format, statement.overtimeHoursPerDay),
            days: format.integer(statement.overtimeDays),
          })}
          amount={format.currency(statement.overtimeAmountVnd)}
          swatch={overtimeColor}
        />
        <BreakdownRow label={t('payroll.company.dispatcher.statement.kpi')} amount={format.currency(statement.kpiAmountVnd)} swatch={kpiColor} />
        {statement.penaltyVnd > 0 ? (
          <BreakdownRow
            label={t('payroll.breakdown.penalty')}
            hint={statement.penaltyNote ?? undefined}
            tone="danger"
            amount={t('payroll.breakdown.penaltyAmount', { amount: format.currency(statement.penaltyVnd) })}
          />
        ) : null}
      </PayrollBreakdownShell>
    </>
  )
}
