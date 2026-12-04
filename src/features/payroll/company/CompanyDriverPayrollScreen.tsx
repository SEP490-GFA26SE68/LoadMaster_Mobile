import { CircleMinus } from 'lucide-react-native'
import { useState } from 'react'

import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'

import type { PayrollPeriodKey } from '../payroll-period'
import { PayrollBreakdownCard } from '../PayrollBreakdownCard'
import { PayrollDraftNotice, PayrollSummaryHero } from '../PayrollSummaryCard'
import { BaseSalaryAction } from './BaseSalaryAction'
import type { CalculatedDriverPayroll } from './company-driver-payroll-model'
import { CompanyDriverTripList } from './CompanyDriverTripList'
import { PayrollStatementFrame, UncalculatedPerson } from './PayrollStatementFrame'
import { PenaltySheet } from './PenaltySheet'
import { useDriverStatement } from './useCompanyPayroll'

type CompanyDriverPayrollScreenProps = { readonly driverId: string; readonly period: PayrollPeriodKey }

/** Phiếu lương của một tài xế trong một kỳ, quản lý công ty xem: đủ số cả khi còn là bản nháp; phạt chỉ nhập được ở bản nháp. */
export function CompanyDriverPayrollScreen({ driverId, period }: CompanyDriverPayrollScreenProps) {
  const query = useDriverStatement(period, driverId)
  const [saved, setSaved] = useState<string | null>(null)

  return (
    <PayrollStatementFrame
      group="driver"
      query={query}
      saved={saved}
      hero={(statement) => (statement.calculated ? <PayrollSummaryHero statement={statement} /> : undefined)}>
      {(statement) =>
        statement.calculated ? (
          <>
            <PayrollDraftNotice status={statement.status} />
            <PayrollBreakdownCard statement={statement} />
            <CompanyDriverTripList trips={statement.trips} />
            <PenaltyAction driverId={driverId} statement={statement} onSaved={setSaved} />
            <BaseSalaryAction
              group="driver"
              personId={driverId}
              personName={statement.driverName}
              period={period}
              currentVnd={statement.baseSalaryVnd}
              onSaved={setSaved}
            />
          </>
        ) : (
          <UncalculatedPerson group="driver" name={statement.driverName} period={period} />
        )
      }
    </PayrollStatementFrame>
  )
}

type PenaltyActionProps = {
  readonly driverId: string
  readonly statement: CalculatedDriverPayroll
  readonly onSaved: (message: string | null) => void
}

/** Kỳ chốt giữa lúc đang nhập thì chỉ ẩn nút: tờ đang mở còn nguyên số và câu lỗi. */
function PenaltyAction({ driverId, statement, onSaved }: PenaltyActionProps) {
  const t = useT()
  const [sheet, setSheet] = useState({ id: 0, open: false })
  const penaltyVnd = statement.penaltyVnd ?? 0

  function handleOpen() {
    onSaved(null)
    setSheet((previous) => ({ id: previous.id + 1, open: true }))
  }

  return (
    <>
      {statement.status === 'DRAFT' ? (
        <Button variant="secondary" icon={CircleMinus} write onPress={handleOpen}>
          {t(penaltyVnd > 0 ? 'payroll.company.driver.penalty.edit' : 'payroll.company.driver.penalty.add')}
        </Button>
      ) : null}
      <PenaltySheet
        key={sheet.id}
        open={sheet.open}
        driverId={driverId}
        driverName={statement.driverName}
        period={statement.period}
        penaltyVnd={penaltyVnd}
        note={statement.penaltyNote ?? ''}
        onClose={() => setSheet((previous) => ({ ...previous, open: false }))}
        onSaved={() => onSaved(t('payroll.company.driver.penalty.done'))}
      />
    </>
  )
}
