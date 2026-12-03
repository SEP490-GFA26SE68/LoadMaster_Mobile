import { useFormat, useT } from '@/lib/i18n'

import type { CalculatedDispatcherPayroll } from './company/company-dispatcher-payroll-model'
import { decimalText } from './payroll-number'
import { BreakdownRow, PayrollBreakdownShell } from './PayrollBreakdownCard'
import { MetricTile, PayrollHero } from './PayrollSummaryCard'

type DispatcherPayrollCardsProps = {
  readonly statement: CalculatedDispatcherPayroll
  /** Câu của bản nháp khi người xem là quản lý công ty; vắng là câu dành cho chính người nhận lương. */
  readonly draftNotice?: string
}

/** Phiếu lương đã tính của một điều phối viên: tổng lương, ngày tăng ca, KPI và từng khoản. */
export function DispatcherPayrollCards({ statement, draftNotice }: DispatcherPayrollCardsProps) {
  const t = useT()
  const format = useFormat()
  const kpiAchieved = statement.kpiAmountVnd > 0
  return (
    <>
      <PayrollHero
        period={statement.period}
        status={statement.status}
        name={statement.dispatcherName}
        {...(draftNotice === undefined ? {} : { draftNotice })}
        totalVnd={statement.totalSalaryVnd}
        metrics={
          <>
            <MetricTile label={t('payroll.company.dispatcher.line.days')} value={format.integer(statement.overtimeDays)} />
            <MetricTile
              label={t('payroll.company.dispatcher.line.kpi')}
              value={t(kpiAchieved ? 'payroll.company.dispatcher.line.achieved' : 'payroll.company.dispatcher.line.notAchieved')}
            />
          </>
        }
      />
      <PayrollBreakdownShell totalVnd={statement.totalSalaryVnd}>
        <BreakdownRow label={t('payroll.breakdown.baseSalary')} amount={format.currency(statement.baseSalaryVnd)} />
        <BreakdownRow
          label={t('payroll.company.dispatcher.statement.overtime')}
          hint={t('payroll.company.dispatcher.statement.overtimeFormula', {
            rate: format.currency(statement.overtimeVndPerHour),
            hours: decimalText(format, statement.overtimeHoursPerDay),
            days: format.integer(statement.overtimeDays),
          })}
          amount={format.currency(statement.overtimeAmountVnd)}
        />
        <BreakdownRow label={t('payroll.company.dispatcher.statement.kpi')} amount={format.currency(statement.kpiAmountVnd)} />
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
