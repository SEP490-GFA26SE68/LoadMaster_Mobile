import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'

import { Banner } from '@/components/Banner'
import { ChoiceGroup } from '@/components/ChoiceGroup'
import { useFormat, useT } from '@/lib/i18n'

import { payrollPeriodParts } from '../payroll-period'
import { AmountField } from './AmountField'
import { daysInPeriod, type CalculatedDispatcherPayroll } from './company-dispatcher-payroll-model'
import { FormSheet } from './FormSheet'
import { dispatcherLineSchema, KPI_RESULTS, type DispatcherLineFormInput, type DispatcherLineFormValues } from './person-forms'
import { isRateFormError } from './rate-form'
import { useUpdateDispatcherLine } from './useCompanyPayroll'
import { useSheetSave } from './useSheetSave'

type DispatcherLineSheetProps = {
  readonly open: boolean
  readonly statement: CalculatedDispatcherPayroll
  /** Tiền KPI khi đạt của kỳ; 0 là mức lương chưa có. */
  readonly kpiBonusVnd: number
  readonly onClose: () => void
  readonly onSaved: () => void
}

/** Tờ chấm số ngày tăng ca và KPI của một điều phối viên. Nơi gọi đổi `key` mỗi lần mở. */
export function DispatcherLineSheet({ open, statement, kpiBonusVnd, onClose, onSaved }: DispatcherLineSheetProps) {
  const t = useT()
  const format = useFormat()
  const mutation = useUpdateDispatcherLine()
  const { failure, save } = useSheetSave()
  const form = useForm<DispatcherLineFormInput, unknown, DispatcherLineFormValues>({
    resolver: zodResolver(dispatcherLineSchema({ maxDays: daysInPeriod(statement.period), kpiBonusVnd })),
    defaultValues: { overtimeDays: String(statement.overtimeDays), kpi: statement.kpiAmountVnd > 0 ? 'achieved' : 'notAchieved' },
  })

  const submit = form.handleSubmit((values) =>
    save(
      () => mutation.mutateAsync({ dispatcherId: statement.dispatcherId, period: statement.period, ...values }),
      () => {
        onClose()
        onSaved()
      },
    ),
  )

  return (
    <FormSheet
      open={open}
      title={t('payroll.company.dispatcher.line.title', { name: statement.dispatcherName })}
      description={t('payroll.company.dispatcher.line.description', { period: t('payroll.period.label', payrollPeriodParts(statement.period)) })}
      submitLabel={t('payroll.company.dispatcher.line.submit')}
      pending={mutation.isPending}
      failure={failure}
      onClose={onClose}
      onSubmit={() => void submit()}>
      {statement.status === 'LOCKED' ? <Banner tone="warning">{t('payroll.company.dispatcher.line.lockedNotice')}</Banner> : null}
      <Controller
        control={form.control}
        name="overtimeDays"
        render={({ field, fieldState }) => (
          <AmountField
            label={t('payroll.company.dispatcher.line.days')}
            unit="days"
            value={field.value}
            error={fieldState.error?.message}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
      <Controller
        control={form.control}
        name="kpi"
        render={({ field, fieldState }) => (
          <ChoiceGroup
            label={t('payroll.company.dispatcher.line.kpi')}
            choices={KPI_RESULTS.map((value) => ({
              value,
              label: t(`payroll.company.dispatcher.line.${value}`),
              ...(value === 'achieved' && kpiBonusVnd > 0
                ? { description: t('payroll.company.dispatcher.line.achievedValue', { amount: format.currency(kpiBonusVnd) }) }
                : {}),
            }))}
            value={field.value}
            onChange={field.onChange}
            error={isRateFormError(fieldState.error?.message) ? t(`payroll.company.errors.${fieldState.error.message}`) : undefined}
          />
        )}
      />
    </FormSheet>
  )
}
