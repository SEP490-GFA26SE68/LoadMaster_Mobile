import { BadgeDollarSign } from 'lucide-react-native'
import { useState } from 'react'

import { Button } from '@/components/Button'
import { useFormat, useT } from '@/lib/i18n'

import { comparePayrollPeriod, currentPayrollPeriod, payrollPeriodParts, shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import { BaseSalarySheet } from './BaseSalarySheet'
import type { PayrollGroup } from './payroll-groups'

type BaseSalaryActionProps = {
  readonly group: PayrollGroup
  readonly personId: string
  readonly personName: string
  /** Kỳ của phiếu đang xem. */
  readonly period: PayrollPeriodKey
  readonly currentVnd: number | null
  /** Tắt thì chỉ ẩn nút: tờ đang mở còn nguyên số đang nhập và câu lỗi khi kỳ vừa bị chốt. */
  readonly available?: boolean
  /** Câu đã lưu; `null` khi mở tờ để sửa tiếp. */
  readonly onSaved: (message: string | null) => void
}

/** Lương cứng riêng của một người: luôn áp dụng từ một tháng chưa tới — sau tháng này và sau kỳ đang xem. */
export function BaseSalaryAction({ group, personId, personName, period, currentVnd, available = true, onSaved }: BaseSalaryActionProps) {
  const t = useT()
  const format = useFormat()
  const [sheet, setSheet] = useState({ id: 0, open: false })
  const current = currentPayrollPeriod()
  const from = shiftPayrollPeriod(comparePayrollPeriod(period, current) > 0 ? period : current, 1)

  function handleOpen() {
    onSaved(null)
    setSheet((previous) => ({ id: previous.id + 1, open: true }))
  }

  return (
    <>
      {available ? (
        <Button variant="secondary" icon={BadgeDollarSign} write onPress={handleOpen}>
          {t('payroll.company.baseSalary.action')}
        </Button>
      ) : null}
      <BaseSalarySheet
        key={sheet.id}
        group={group}
        open={sheet.open}
        personId={personId}
        personName={personName}
        period={from}
        currentVnd={currentVnd}
        onClose={() => setSheet((previous) => ({ ...previous, open: false }))}
        onSaved={(amountVnd) =>
          onSaved(
            t('payroll.company.baseSalary.done', {
              amount: format.currency(amountVnd),
              month: t('payroll.period.label', payrollPeriodParts(from)),
            }),
          )
        }
      />
    </>
  )
}
