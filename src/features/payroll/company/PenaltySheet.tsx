import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'

import { TextField } from '@/components/TextField'
import { useT } from '@/lib/i18n'

import { payrollPeriodParts, type PayrollPeriodKey } from '../payroll-period'
import { AmountField } from './AmountField'
import { FormSheet } from './FormSheet'
import { PENALTY_NOTE_MAX, penaltySchema, type PenaltyFormInput, type PenaltyFormValues } from './person-forms'
import { isRateFormError } from './rate-form'
import { useSetDriverPenalty } from './useCompanyPayroll'
import { useSheetSave } from './useSheetSave'

type PenaltySheetProps = {
  readonly open: boolean
  readonly driverId: string
  readonly driverName: string
  readonly period: PayrollPeriodKey
  readonly penaltyVnd: number
  readonly note: string
  readonly onClose: () => void
  readonly onSaved: () => void
}

/** Tờ nhập tiền phạt của một tài xế trong kỳ bản nháp. Nơi gọi đổi `key` mỗi lần mở. */
export function PenaltySheet({ open, driverId, driverName, period, penaltyVnd, note, onClose, onSaved }: PenaltySheetProps) {
  const t = useT()
  const mutation = useSetDriverPenalty()
  const { failure, save } = useSheetSave()
  const form = useForm<PenaltyFormInput, unknown, PenaltyFormValues>({
    resolver: zodResolver(penaltySchema),
    defaultValues: { amount: String(penaltyVnd), note },
  })

  const submit = form.handleSubmit((values) =>
    save(
      () => mutation.mutateAsync({ driverId, period, ...values }),
      () => {
        onClose()
        onSaved()
      },
    ),
  )

  return (
    <FormSheet
      open={open}
      title={t('payroll.company.driver.penalty.title', { name: driverName })}
      description={t('payroll.company.driver.penalty.description', { period: t('payroll.period.label', payrollPeriodParts(period)) })}
      submitLabel={t('payroll.company.driver.penalty.submit')}
      pending={mutation.isPending}
      failure={failure}
      onClose={onClose}
      onSubmit={() => void submit()}>
      <Controller
        control={form.control}
        name="amount"
        render={({ field, fieldState }) => (
          <AmountField
            label={t('payroll.company.driver.penalty.amount')}
            unit="dong"
            value={field.value}
            error={fieldState.error?.message}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
      <Controller
        control={form.control}
        name="note"
        render={({ field, fieldState }) => (
          <TextField
            label={t('payroll.company.driver.penalty.note')}
            hint={t('payroll.company.driver.penalty.noteHint')}
            value={field.value}
            error={isRateFormError(fieldState.error?.message) ? t(`payroll.company.errors.${fieldState.error.message}`) : undefined}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            multiline
            maxLength={PENALTY_NOTE_MAX}
          />
        )}
      />
    </FormSheet>
  )
}
