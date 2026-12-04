import { useState } from 'react'

import { useT } from '@/lib/i18n'

import type { PayrollPeriodKey } from '../payroll-period'
import { WarehousePayrollBreakdownCard, WarehousePayrollSummaryHero, WarehousePayrollTripList } from '../WarehousePayrollCards'
import { BaseSalaryAction } from './BaseSalaryAction'
import { PayrollStatementFrame, UncalculatedPerson } from './PayrollStatementFrame'
import { useWarehouseStatement } from './useCompanyPayroll'

type CompanyWorkerPayrollScreenProps = { readonly workerId: string; readonly period: PayrollPeriodKey }

/** Phiếu lương kho của một nhân viên trong một kỳ, quản lý công ty xem: đủ số cả khi còn là bản nháp, kèm lương cứng riêng của người đó. */
export function CompanyWorkerPayrollScreen({ workerId, period }: CompanyWorkerPayrollScreenProps) {
  const t = useT()
  const query = useWarehouseStatement(period, workerId)
  const [saved, setSaved] = useState<string | null>(null)

  return (
    <PayrollStatementFrame
      group="warehouse"
      query={query}
      saved={saved}
      hero={(statement) => (statement.calculated ? <WarehousePayrollSummaryHero statement={statement} /> : undefined)}>
      {(statement) => (
        <>
          {statement.calculated ? (
            <>
              <WarehousePayrollBreakdownCard statement={statement} />
              <WarehousePayrollTripList trips={statement.trips} empty={t('payroll.company.warehouse.tripsEmpty')} />
            </>
          ) : (
            <UncalculatedPerson group="warehouse" name={statement.workerName} period={period} />
          )}
          {statement.workerName === null ? null : (
            <BaseSalaryAction
              group="warehouse"
              personId={workerId}
              personName={statement.workerName}
              period={period}
              currentVnd={statement.baseSalaryVnd}
              onSaved={setSaved}
            />
          )}
        </>
      )}
    </PayrollStatementFrame>
  )
}
