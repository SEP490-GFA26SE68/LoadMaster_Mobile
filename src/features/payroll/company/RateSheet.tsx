import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { StyleSheet } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { payrollPeriodParts, type PayrollPeriodKey } from '../payroll-period'
import { AmountField } from './AmountField'
import type { WarehousePayrollRate } from './company-warehouse-payroll-model'
import { rateDefaults, rateSchema, type RateFormInput, type RateFormValues } from './rate-form'
import { useSaveWarehousePayrollRate } from './useCompanyWarehousePayroll'

type RateSheetProps = {
  readonly open: boolean
  /** Tháng phiên bản bắt đầu áp dụng. */
  readonly period: PayrollPeriodKey
  /** Phiên bản điền sẵn vào ô; vắng khi công ty chưa có mức nào. */
  readonly source: WarehousePayrollRate | undefined
  /** Câu nói lưu thì điều gì xảy ra. */
  readonly notice: string
  readonly onClose: () => void
  readonly onSaved: (period: PayrollPeriodKey) => void
}

const FIELDS = [
  { name: 'baseSalary', unit: 'vnd', label: 'baseSalary', hint: undefined },
  { name: 'ratePerKg', unit: 'vnd', label: 'ratePerKg', hint: undefined },
  { name: 'kpiTarget', unit: 'kg', label: 'kpiTarget', hint: 'kpiTargetHint' },
  { name: 'kpiBonus', unit: 'vnd', label: 'kpiBonus', hint: 'kpiBonusHint' },
] as const

/** Tờ đặt mức lương nhân viên kho cho một tháng. Nguồn dữ liệu từ chối thì tờ giữ nguyên số đang nhập kèm câu lỗi. Nơi gọi đổi `key` mỗi lần mở. */
export function RateSheet({ open, period, source, notice, onClose, onSaved }: RateSheetProps) {
  const t = useT()
  const save = useSaveWarehousePayrollRate()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm<RateFormInput, unknown, RateFormValues>({ resolver: zodResolver(rateSchema), defaultValues: rateDefaults(source) })

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      await save.mutateAsync({ period, ...values })
      onClose()
      onSaved(period)
    } catch (error) {
      setFailure(dataErrorMessage(error, t))
    }
  })

  return (
    <Sheet
      open={open}
      onClose={onClose}
      busy={save.isPending}
      title={t('payroll.company.rates.effective', { month: t('payroll.period.label', payrollPeriodParts(period)) })}
      description={notice}
      footer={
        <>
          <Button variant="secondary" style={styles.flex} disabled={save.isPending} onPress={onClose}>
            {t('payroll.company.confirm.cancel')}
          </Button>
          <Button style={styles.flex} write loading={save.isPending} onPress={() => void submit()}>
            {t('payroll.company.rates.submit')}
          </Button>
        </>
      }>
      {FIELDS.map(({ name, unit, label, hint }) => (
        <Controller
          key={name}
          control={form.control}
          name={name}
          render={({ field, fieldState }) => (
            <AmountField
              label={t(`payroll.company.rates.${label}`)}
              unit={unit}
              {...(hint === undefined ? {} : { hint: t(`payroll.company.rates.${hint}`) })}
              value={field.value}
              error={fieldState.error?.message}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      ))}
      {failure === null ? null : <Banner tone="danger">{failure}</Banner>}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
})
