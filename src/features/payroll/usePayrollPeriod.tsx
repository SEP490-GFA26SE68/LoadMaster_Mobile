import { useState, type ReactNode } from 'react'

import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'

import { currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod, type PayrollPeriodKey } from './payroll-period'
import { PeriodStepper } from './PeriodStepper'

export type PayrollPeriodControls = {
  readonly period: PayrollPeriodKey
  /** "Tháng 10/2026" của kỳ đang xem. */
  readonly periodLabel: string
  readonly handlePrevious: () => void
  /** Nút "Tháng này" trên dải trời khi đang xem tháng khác; tháng này thì `undefined`. */
  readonly actions: ReactNode
  /** Bộ chọn tháng đặt ở `below` của `Screen`. */
  readonly below: ReactNode
}

/**
 * Bộ chọn kỳ tháng dùng chung cho phiếu lương của tài xế và nhân viên kho: mở ở tháng này (giờ Việt Nam), lùi / tiến từng tháng, không
 * tiến quá tháng này, nút "Tháng này" khi đang xem tháng khác.
 */
export function usePayrollPeriod(): PayrollPeriodControls {
  const t = useT()
  const maxPeriod = currentPayrollPeriod()
  const [period, setPeriod] = useState<PayrollPeriodKey>(maxPeriod)

  const handlePrevious = () => setPeriod((prev) => shiftPayrollPeriod(prev, -1))
  const handleNext = () => {
    setPeriod((prev) => {
      const next = shiftPayrollPeriod(prev, 1)
      return next > maxPeriod ? maxPeriod : next
    })
  }

  const actions =
    period === maxPeriod ? undefined : (
      <Button variant="skySolid" onPress={() => setPeriod(maxPeriod)}>
        {t('payroll.period.currentButton')}
      </Button>
    )

  return {
    period,
    periodLabel: t('payroll.period.label', payrollPeriodParts(period)),
    handlePrevious,
    actions,
    below: <PeriodStepper period={period} maxPeriod={maxPeriod} onPrevious={handlePrevious} onNext={handleNext} />,
  }
}
