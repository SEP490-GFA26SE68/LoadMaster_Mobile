import { z } from 'zod'

import type { MessageKey } from '@/lib/i18n'

import type { AmountUnit } from './amount-units'
import type { CompanyPayrollRate, RateValues } from './company-payroll-sources'
import type { PayrollGroup } from './payroll-groups'
import { amountField, daysField, fieldText, hoursField, kpiShape, percentField, rateDefaults, rateSchema, readKpi } from './rate-form'

type FieldKey = Extract<MessageKey, `payroll.company.${PayrollGroup}.fields.${string}`>

type RateField = {
  /** Tên ô trong form. */
  readonly name: string
  readonly unit: AmountUnit
  readonly label: FieldKey
  readonly hint?: FieldKey
}

/** Form mức lương của một nhóm: các ô theo thứ tự trên tờ, luật kiểm và số điền sẵn. */
type RateForm = {
  readonly fields: readonly RateField[]
  readonly schema: z.ZodType<RateValues, Record<string, string>>
  readonly defaults: (rate: CompanyPayrollRate | undefined) => Record<string, string>
}

const driverSchema = z
  .object({ baseSalary: amountField, ratePerKg: amountField, commission: percentField, handlingFee: amountField, handlingDriver: percentField, ...kpiShape })
  .transform((value, ctx): RateValues => {
    const kpi = readKpi(value, ctx)
    if (kpi === null) return z.NEVER
    return {
      group: 'driver',
      rate: {
        baseSalaryVnd: value.baseSalary,
        rateVndPerKg: value.ratePerKg,
        commissionPercent: value.commission,
        handlingFeeVndPerKg: value.handlingFee,
        handlingDriverPercent: value.handlingDriver,
        ...kpi,
      },
    }
  })

const dispatcherSchema = z
  .object({ baseSalary: amountField, overtimeRate: amountField, overtimeHours: hoursField, overtimeDays: daysField, kpiAmount: amountField })
  .transform(
    (value): RateValues => ({
      group: 'dispatcher',
      rate: {
        baseSalaryVnd: value.baseSalary,
        overtimeVndPerHour: value.overtimeRate,
        overtimeHoursPerDay: value.overtimeHours,
        overtimeDaysPerMonth: value.overtimeDays,
        kpiAmountVnd: value.kpiAmount,
      },
    }),
  )

export const RATE_FORMS: Readonly<Record<PayrollGroup, RateForm>> = {
  driver: {
    fields: [
      { name: 'baseSalary', unit: 'vnd', label: 'payroll.company.driver.fields.baseSalary' },
      { name: 'ratePerKg', unit: 'vnd', label: 'payroll.company.driver.fields.ratePerKg' },
      { name: 'commission', unit: 'percent', label: 'payroll.company.driver.fields.commission' },
      { name: 'handlingFee', unit: 'vnd', label: 'payroll.company.driver.fields.handlingFee', hint: 'payroll.company.driver.fields.handlingFeeHint' },
      { name: 'handlingDriver', unit: 'percent', label: 'payroll.company.driver.fields.handlingDriver', hint: 'payroll.company.driver.fields.handlingDriverHint' },
      { name: 'kpiTarget', unit: 'kg', label: 'payroll.company.driver.fields.kpiTarget', hint: 'payroll.company.driver.fields.kpiTargetHint' },
      { name: 'kpiBonus', unit: 'vnd', label: 'payroll.company.driver.fields.kpiBonus', hint: 'payroll.company.driver.fields.kpiBonusHint' },
    ],
    schema: driverSchema,
    defaults: (source) => {
      const rate = source?.group === 'driver' ? source : undefined
      return {
        baseSalary: fieldText(rate?.baseSalaryVnd),
        ratePerKg: fieldText(rate?.rateVndPerKg),
        commission: fieldText(rate?.commissionPercent),
        handlingFee: fieldText(rate?.handlingFeeVndPerKg ?? 0),
        handlingDriver: fieldText(rate?.handlingDriverPercent ?? 0),
        kpiTarget: fieldText(rate?.kpiTargetKg),
        kpiBonus: fieldText(rate?.kpiBonusVnd),
      }
    },
  },
  dispatcher: {
    fields: [
      { name: 'baseSalary', unit: 'vnd', label: 'payroll.company.dispatcher.fields.baseSalary' },
      { name: 'overtimeRate', unit: 'vnd', label: 'payroll.company.dispatcher.fields.overtimeRate' },
      { name: 'overtimeHours', unit: 'hours', label: 'payroll.company.dispatcher.fields.overtimeHours' },
      { name: 'overtimeDays', unit: 'days', label: 'payroll.company.dispatcher.fields.overtimeDays', hint: 'payroll.company.dispatcher.fields.overtimeDaysHint' },
      { name: 'kpiAmount', unit: 'vnd', label: 'payroll.company.dispatcher.fields.kpiAmount', hint: 'payroll.company.dispatcher.fields.kpiAmountHint' },
    ],
    schema: dispatcherSchema,
    defaults: (source) => {
      const rate = source?.group === 'dispatcher' ? source : undefined
      return {
        baseSalary: fieldText(rate?.baseSalaryVnd),
        overtimeRate: fieldText(rate?.overtimeVndPerHour),
        overtimeHours: fieldText(rate?.overtimeHoursPerDay),
        overtimeDays: fieldText(rate?.overtimeDaysPerMonth),
        kpiAmount: fieldText(rate?.kpiAmountVnd),
      }
    },
  },
  warehouse: {
    fields: [
      { name: 'baseSalary', unit: 'vnd', label: 'payroll.company.warehouse.fields.baseSalary' },
      { name: 'ratePerKg', unit: 'vnd', label: 'payroll.company.warehouse.fields.ratePerKg' },
      { name: 'kpiTarget', unit: 'kg', label: 'payroll.company.warehouse.fields.kpiTarget', hint: 'payroll.company.warehouse.fields.kpiTargetHint' },
      { name: 'kpiBonus', unit: 'vnd', label: 'payroll.company.warehouse.fields.kpiBonus', hint: 'payroll.company.warehouse.fields.kpiBonusHint' },
    ],
    schema: rateSchema.transform((rate): RateValues => ({ group: 'warehouse', rate })),
    defaults: (source) => rateDefaults(source?.group === 'warehouse' ? source : undefined),
  },
}
