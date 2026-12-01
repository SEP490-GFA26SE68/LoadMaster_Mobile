import { Award, Briefcase, ClipboardPenLine, Clock } from 'lucide-react-native'
import { useState } from 'react'

import { Button } from '@/components/Button'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { decimalText } from '../payroll-number'
import type { PayrollPeriodKey } from '../payroll-period'
import { BreakdownRow, PayrollBreakdownShell } from '../PayrollBreakdownCard'
import { MetricTile, PayrollHero } from '../PayrollSummaryCard'
import { BaseSalaryAction } from './BaseSalaryAction'
import { kpiBonusOf, type CalculatedDispatcherPayroll } from './company-dispatcher-payroll-model'
import { DispatcherLineSheet } from './DispatcherLineSheet'
import { PayrollStatementFrame, UncalculatedPerson } from './PayrollStatementFrame'
import { useCompanyPayrollPeriod, useCompanyPayrollRates, useDispatcherStatement } from './useCompanyPayroll'

type CompanyDispatcherPayrollScreenProps = { readonly dispatcherId: string; readonly period: PayrollPeriodKey }

/** Phiếu lương của một điều phối viên trong một kỳ, quản lý công ty xem và chấm ngày tăng ca, KPI. */
export function CompanyDispatcherPayrollScreen({ dispatcherId, period }: CompanyDispatcherPayrollScreenProps) {
  const query = useDispatcherStatement(period, dispatcherId)
  const [saved, setSaved] = useState<string | null>(null)

  return (
    <PayrollStatementFrame group="dispatcher" query={query} saved={saved}>
      {(statement) =>
        statement.calculated ? (
          <>
            <DispatcherStatement statement={statement} />
            <LineAction statement={statement} onSaved={setSaved} />
            <BaseSalaryAction
              group="dispatcher"
              personId={dispatcherId}
              personName={statement.dispatcherName}
              period={period}
              currentVnd={statement.baseSalaryVnd}
              available={statement.status === 'DRAFT'}
              onSaved={setSaved}
            />
          </>
        ) : (
          <UncalculatedPerson group="dispatcher" name={statement.dispatcherName} period={period} />
        )
      }
    </PayrollStatementFrame>
  )
}

function DispatcherStatement({ statement }: { readonly statement: CalculatedDispatcherPayroll }) {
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
        draftNotice={t('payroll.company.dispatcher.draftNotice')}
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
      </PayrollBreakdownShell>
    </>
  )
}

type LineActionProps = { readonly statement: CalculatedDispatcherPayroll; readonly onSaved: (message: string | null) => void }

function LineAction({ statement, onSaved }: LineActionProps) {
  const t = useT()
  const board = useCompanyPayrollPeriod('dispatcher', statement.period)
  const rates = useCompanyPayrollRates('dispatcher')
  const [sheet, setSheet] = useState({ id: 0, open: false })
  const dispatcherRates = (rates.data ?? []).filter((rate) => rate.group === 'dispatcher')
  const periodKpiVnd = board.data?.group === 'dispatcher' ? board.data.kpiAmountVnd : 0
  // Mở tờ trước khi đọc xong mức KPI thì lựa chọn "Đạt" bị từ chối oan
  const ready = !board.isPending && !rates.isPending

  function handleOpen() {
    onSaved(null)
    setSheet((previous) => ({ id: previous.id + 1, open: true }))
  }

  return (
    <>
      <Button variant="secondary" icon={ClipboardPenLine} write disabled={!ready} onPress={handleOpen}>
        {t('payroll.company.dispatcher.line.action')}
      </Button>
      <DispatcherLineSheet
        key={sheet.id}
        open={sheet.open}
        statement={statement}
        kpiBonusVnd={kpiBonusOf(statement.period, dispatcherRates, periodKpiVnd)}
        onClose={() => setSheet((previous) => ({ ...previous, open: false }))}
        onSaved={() => onSaved(t('payroll.company.dispatcher.line.done'))}
      />
    </>
  )
}
