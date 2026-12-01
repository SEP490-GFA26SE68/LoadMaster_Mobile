import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'

import { useT } from '@/lib/i18n'

import { payrollPeriodParts, type PayrollPeriodKey } from '../payroll-period'
import { AmountField } from './AmountField'
import { FormSheet } from './FormSheet'
import type { PayrollGroup } from './payroll-groups'
import { baseSalarySchema, fieldText, type BaseSalaryFormInput, type BaseSalaryFormValues } from './rate-form'
import { useSetBaseSalary } from './useCompanyPayroll'
import { useSheetSave } from './useSheetSave'

type BaseSalarySheetProps = {
  readonly group: PayrollGroup
  readonly open: boolean
  readonly personId: string
  readonly personName: string
  /** Tháng bắt đầu áp dụng. */
  readonly period: PayrollPeriodKey
  /** Lương cứng đang có, điền sẵn vào ô. */
  readonly currentVnd: number | null
  readonly onClose: () => void
  readonly onSaved: (amountVnd: number) => void
}

/** Tờ đặt lương cứng riêng cho một người. Nguồn dữ liệu từ chối thì tờ giữ nguyên số đang nhập kèm câu lỗi. Nơi gọi đổi `key` mỗi lần mở. */
export function BaseSalarySheet({ group, open, personId, personName, period, currentVnd, onClose, onSaved }: BaseSalarySheetProps) {
  const t = useT()
  const mutation = useSetBaseSalary(group)
  const { failure, save } = useSheetSave()
  const form = useForm<BaseSalaryFormInput, unknown, BaseSalaryFormValues>({
    resolver: zodResolver(baseSalarySchema),
    defaultValues: { baseSalary: fieldText(currentVnd) },
  })

  const submit = form.handleSubmit(({ baseSalaryVnd }) =>
    save(
      () => mutation.mutateAsync({ personId, period, baseSalaryVnd }),
      () => {
        onClose()
        onSaved(baseSalaryVnd)
      },
    ),
  )

  return (
    <FormSheet
      open={open}
      title={t('payroll.company.baseSalary.title', { name: personName })}
      description={t(`payroll.company.${group}.baseSalaryDescription`, { month: t('payroll.period.label', payrollPeriodParts(period)) })}
      submitLabel={t('payroll.company.baseSalary.submit')}
      pending={mutation.isPending}
      failure={failure}
      onClose={onClose}
      onSubmit={() => void submit()}>
      <Controller
        control={form.control}
        name="baseSalary"
        render={({ field, fieldState }) => (
          <AmountField
            label={t('payroll.company.baseSalary.field')}
            value={field.value}
            error={fieldState.error?.message}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
    </FormSheet>
  )
}
