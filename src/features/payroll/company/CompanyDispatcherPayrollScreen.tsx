import { ClipboardPenLine } from 'lucide-react-native'
import { useState } from 'react'

import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'

import { DispatcherPayrollCards, DispatcherPayrollHero } from '../DispatcherPayrollCards'
import type { PayrollPeriodKey } from '../payroll-period'
import { BaseSalaryAction } from './BaseSalaryAction'
import { kpiBonusOf, type CalculatedDispatcherPayroll } from './company-dispatcher-payroll-model'
import { DispatcherLineSheet } from './DispatcherLineSheet'
import { PayrollStatementFrame, UncalculatedPerson } from './PayrollStatementFrame'
import { useCompanyPayrollPeriod, useCompanyPayrollRates, useDispatcherStatement } from './useCompanyPayroll'

type CompanyDispatcherPayrollScreenProps = { readonly dispatcherId: string; readonly period: PayrollPeriodKey }

/** Phiếu lương của một điều phối viên trong một kỳ, quản lý công ty xem và chấm ngày tăng ca, KPI. */
export function CompanyDispatcherPayrollScreen({ dispatcherId, period }: CompanyDispatcherPayrollScreenProps) {
  const t = useT()
  const query = useDispatcherStatement(period, dispatcherId)
  const [saved, setSaved] = useState<string | null>(null)

  return (
    <PayrollStatementFrame
      group="dispatcher"
      query={query}
      saved={saved}
      hero={(statement) => (statement.calculated ? <DispatcherPayrollHero statement={statement} /> : undefined)}>
      {(statement) =>
        statement.calculated ? (
          <>
            <DispatcherPayrollCards statement={statement} draftNotice={t('payroll.company.dispatcher.draftNotice')} />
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
