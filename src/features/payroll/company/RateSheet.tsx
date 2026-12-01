import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'

import { useT } from '@/lib/i18n'

import { payrollPeriodParts, type PayrollPeriodKey } from '../payroll-period'
import { AmountField } from './AmountField'
import type { CompanyPayrollRate, RateValues } from './company-payroll-sources'
import { FormSheet } from './FormSheet'
import type { PayrollGroup } from './payroll-groups'
import { RATE_FORMS } from './rate-forms'
import { useSaveCompanyRate } from './useCompanyPayroll'
import { useSheetSave } from './useSheetSave'

type RateSheetProps = {
  readonly group: PayrollGroup
  readonly open: boolean
  /** Tháng phiên bản bắt đầu áp dụng. */
  readonly period: PayrollPeriodKey
  /** Phiên bản điền sẵn vào ô; vắng khi công ty chưa có mức nào. */
  readonly source: CompanyPayrollRate | undefined
  /** Câu nói lưu thì điều gì xảy ra. */
  readonly notice: string
  readonly onClose: () => void
  readonly onSaved: (period: PayrollPeriodKey) => void
}

/** Tờ đặt mức lương của một nhóm cho một tháng. Nguồn dữ liệu từ chối thì tờ giữ nguyên số đang nhập kèm câu lỗi. Nơi gọi đổi `key` mỗi lần mở. */
export function RateSheet({ group, open, period, source, notice, onClose, onSaved }: RateSheetProps) {
  const t = useT()
  const { fields, schema, defaults } = RATE_FORMS[group]
  const mutation = useSaveCompanyRate()
  const { failure, save } = useSheetSave()
  const form = useForm<Record<string, string>, unknown, RateValues>({ resolver: zodResolver(schema), defaultValues: defaults(source) })

  const submit = form.handleSubmit((values) =>
    save(
      () => mutation.mutateAsync({ period, values }),
      () => {
        onClose()
        onSaved(period)
      },
    ),
  )

  return (
    <FormSheet
      open={open}
      title={t('payroll.company.rates.effective', { month: t('payroll.period.label', payrollPeriodParts(period)) })}
      description={notice}
      submitLabel={t('payroll.company.rates.submit')}
      pending={mutation.isPending}
      failure={failure}
      onClose={onClose}
      onSubmit={() => void submit()}>
      {fields.map(({ name, unit, label, hint }) => (
        <Controller
          key={name}
          control={form.control}
          name={name}
          render={({ field, fieldState }) => (
            <AmountField
              label={t(label)}
              unit={unit}
              {...(hint === undefined ? {} : { hint: t(hint) })}
              value={field.value ?? ''}
              error={fieldState.error?.message}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      ))}
    </FormSheet>
  )
}
