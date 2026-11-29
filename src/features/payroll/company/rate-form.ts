import { z } from 'zod'

import { shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { WarehousePayrollRate } from './company-warehouse-payroll-model'

export const RATE_FORM_ERRORS = ['amountInvalid', 'targetInvalid', 'bonusRequired', 'bonusInvalid'] as const
export type RateFormError = (typeof RATE_FORM_ERRORS)[number]

export const isRateFormError = (code: string | undefined): code is RateFormError => RATE_FORM_ERRORS.some((item) => item === code)

/** Cột của máy chủ: tiền 13 chữ số, khối lượng 12 chữ số, cả hai tối đa hai chữ số thập phân. */
const AMOUNT = /^\d{1,13}(\.\d{1,2})?$/
const WEIGHT = /^\d{1,12}(\.\d{1,2})?$/

function parseDecimal(text: string, pattern: RegExp): number | null {
  const plain = text.replace(/\s/g, '').replace(',', '.')
  return pattern.test(plain) ? Number(plain) : null
}

/** Số tiền gõ trên điện thoại: dấu chấm hay dấu phẩy là dấu thập phân, khoảng trắng được bỏ qua. `null`: không phải số tiền hợp lệ. */
export const parseAmount = (text: string): number | null => parseDecimal(text, AMOUNT)

export const parseWeightKg = (text: string): number | null => parseDecimal(text, WEIGHT)

const amountField = z.string().transform((text, ctx) => {
  const amount = parseAmount(text)
  if (amount !== null) return amount
  ctx.addIssue({ code: 'custom', message: 'amountInvalid' satisfies RateFormError })
  return z.NEVER
})

/** Ô KPI để trống là công ty không dùng KPI; có chỉ tiêu thì tiền thưởng bắt buộc. Máy chủ làm tròn tiền thưởng nên dưới nửa đồng là 0. */
export const rateSchema = z
  .object({ baseSalary: amountField, ratePerKg: amountField, kpiTarget: z.string(), kpiBonus: z.string() })
  .transform((value, ctx) => {
    const base = { baseSalaryVnd: value.baseSalary, rateVndPerKg: value.ratePerKg }
    if (value.kpiTarget.trim() === '') return { ...base, kpiTargetKg: null, kpiBonusVnd: null }
    const kpiTargetKg = parseWeightKg(value.kpiTarget)
    const kpiBonusVnd = parseAmount(value.kpiBonus)
    const issue = (path: 'kpiTarget' | 'kpiBonus', message: RateFormError) => ctx.addIssue({ code: 'custom', path: [path], message })
    const targetOk = kpiTargetKg !== null && kpiTargetKg > 0
    const bonusOk = kpiBonusVnd !== null && kpiBonusVnd >= 0.5
    if (!targetOk) issue('kpiTarget', 'targetInvalid')
    if (!bonusOk) issue('kpiBonus', value.kpiBonus.trim() === '' ? 'bonusRequired' : 'bonusInvalid')
    return targetOk && bonusOk ? { ...base, kpiTargetKg, kpiBonusVnd } : z.NEVER
  })

export type RateFormInput = z.input<typeof rateSchema>
export type RateFormValues = z.output<typeof rateSchema>

export const baseSalarySchema = z.object({ baseSalary: amountField }).transform(({ baseSalary }) => ({ baseSalaryVnd: baseSalary }))

export type BaseSalaryFormInput = z.input<typeof baseSalarySchema>
export type BaseSalaryFormValues = z.output<typeof baseSalarySchema>

const text = (value: number | null | undefined) => (value === null || value === undefined ? '' : String(value))

/** Form mở với số của phiên bản gần nhất để quản lý chỉ sửa phần thay đổi. */
export function rateDefaults(rate: WarehousePayrollRate | undefined): RateFormInput {
  return {
    baseSalary: text(rate?.baseSalaryVnd),
    ratePerKg: text(rate?.rateVndPerKg),
    kpiTarget: text(rate?.kpiTargetKg),
    kpiBonus: text(rate?.kpiBonusVnd),
  }
}

/** Phiên bản mới chỉ áp dụng từ tháng sau; công ty chưa có phiên bản nào thì được áp dụng ngay tháng này. */
export function earliestRatePeriod(rates: readonly WarehousePayrollRate[], current: PayrollPeriodKey): PayrollPeriodKey {
  return rates.length === 0 ? current : shiftPayrollPeriod(current, 1)
}
