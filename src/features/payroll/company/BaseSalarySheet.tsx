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
import { baseSalarySchema, type BaseSalaryFormInput, type BaseSalaryFormValues } from './rate-form'
import { useSetWarehouseBaseSalary } from './useCompanyWarehousePayroll'

type BaseSalarySheetProps = {
  readonly open: boolean
  readonly workerId: string
  readonly workerName: string
  /** Tháng áp dụng: tháng sau, theo luật của máy chủ. */
  readonly period: PayrollPeriodKey
  /** Lương cứng đang có, điền sẵn vào ô. */
  readonly currentVnd: number | null
  readonly onClose: () => void
  readonly onSaved: (amountVnd: number) => void
}

/** Tờ đặt lương cứng riêng cho một nhân viên kho. Nguồn dữ liệu từ chối thì tờ giữ nguyên số đang nhập kèm câu lỗi. Nơi gọi đổi `key` mỗi lần mở. */
export function BaseSalarySheet({ open, workerId, workerName, period, currentVnd, onClose, onSaved }: BaseSalarySheetProps) {
  const t = useT()
  const save = useSetWarehouseBaseSalary()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm<BaseSalaryFormInput, unknown, BaseSalaryFormValues>({
    resolver: zodResolver(baseSalarySchema),
    defaultValues: { baseSalary: currentVnd === null ? '' : String(currentVnd) },
  })

  const submit = form.handleSubmit(async ({ baseSalaryVnd }) => {
    setFailure(null)
    try {
      await save.mutateAsync({ personId: workerId, period, baseSalaryVnd })
      onClose()
      onSaved(baseSalaryVnd)
    } catch (error) {
      setFailure(dataErrorMessage(error, t))
    }
  })

  return (
    <Sheet
      open={open}
      onClose={onClose}
      busy={save.isPending}
      title={t('payroll.company.baseSalary.title', { name: workerName })}
      description={t('payroll.company.baseSalary.description', { month: t('payroll.period.label', payrollPeriodParts(period)) })}
      footer={
        <>
          <Button variant="secondary" style={styles.flex} disabled={save.isPending} onPress={onClose}>
            {t('payroll.company.confirm.cancel')}
          </Button>
          <Button style={styles.flex} write loading={save.isPending} onPress={() => void submit()}>
            {t('payroll.company.baseSalary.submit')}
          </Button>
        </>
      }>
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
      {failure === null ? null : <Banner tone="danger">{failure}</Banner>}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
})
