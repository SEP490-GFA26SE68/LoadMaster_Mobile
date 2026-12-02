import { Award, Briefcase, CircleMinus, Clock } from 'lucide-react-native'

import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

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
  const { badgeTones } = useTheme()
  const t = useT()
  const format = useFormat()
  const kpiAchieved = statement.kpiAmountVnd > 0
  const kpiTone = kpiAchieved ? 'success' : 'neutral'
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
            <MetricTile
              tone="warning"
              icon={<Clock color={badgeTones.warning.fg} size={15} strokeWidth={1.75} />}
              label={t('payroll.company.dispatcher.line.days')}
              value={format.integer(statement.overtimeDays)}
            />
            <MetricTile
              tone={kpiTone}
              icon={<Award color={badgeTones[kpiTone].fg} size={15} strokeWidth={1.75} />}
              label={t('payroll.company.dispatcher.line.kpi')}
              value={t(kpiAchieved ? 'payroll.company.dispatcher.line.achieved' : 'payroll.company.dispatcher.line.notAchieved')}
            />
          </>
        }
      />
      <PayrollBreakdownShell totalVnd={statement.totalSalaryVnd}>
        <BreakdownRow icon={Briefcase} tone="azure" label={t('payroll.breakdown.baseSalary')} amount={format.currency(statement.baseSalaryVnd)} />
        <BreakdownRow
          icon={Clock}
          tone="warning"
          label={t('payroll.company.dispatcher.statement.overtime')}
          hint={t('payroll.company.dispatcher.statement.overtimeFormula', {
            rate: format.currency(statement.overtimeVndPerHour),
            hours: decimalText(format, statement.overtimeHoursPerDay),
            days: format.integer(statement.overtimeDays),
          })}
          amount={format.currency(statement.overtimeAmountVnd)}
        />
        <BreakdownRow
          icon={Award}
          tone={kpiTone}
          label={t('payroll.company.dispatcher.statement.kpi')}
          amount={format.currency(statement.kpiAmountVnd)}
        />
        {statement.penaltyVnd > 0 ? (
          <BreakdownRow
            icon={CircleMinus}
            tone="danger"
            label={t('payroll.breakdown.penalty')}
            hint={statement.penaltyNote ?? undefined}
            amount={t('payroll.breakdown.penaltyAmount', { amount: format.currency(statement.penaltyVnd) })}
          />
        ) : null}
      </PayrollBreakdownShell>
    </>
  )
}
