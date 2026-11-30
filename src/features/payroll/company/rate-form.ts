import { z } from 'zod'

import { shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { WarehousePayrollRate } from './company-warehouse-payroll-model'

export const RATE_FORM_ERRORS = [
  'amountInvalid',
  'percentInvalid',
  'hoursInvalid',
  'daysInvalid',
  'targetInvalid',
  'bonusRequired',
  'bonusInvalid',
  'penaltyRequired',
  'penaltyInvalid',
  'penaltyTooLarge',
  'noteRequired',
  'noteTooLong',
  'overtimeDaysInvalid',
  'kpiBonusMissing',
] as const
export type RateFormError = (typeof RATE_FORM_ERRORS)[number]

export const isRateFormError = (code: string | undefined): code is RateFormError => RATE_FORM_ERRORS.some((item) => item === code)

/** Cột của máy chủ: tiền 13 chữ số, khối lượng 12 chữ số, số có phần lẻ đều tối đa hai chữ số thập phân. */
const AMOUNT = /^\d{1,13}(\.\d{1,2})?$/
const WEIGHT = /^\d{1,12}(\.\d{1,2})?$/
const SMALL_DECIMAL = /^\d{1,3}(\.\d{1,2})?$/
const SMALL_INTEGER = /^\d{1,2}$/

function parseDecimal(text: string, pattern: RegExp, max = Infinity): number | null {
  const plain = text.replace(/\s/g, '').replace(',', '.')
  return pattern.test(plain) && Number(plain) <= max ? Number(plain) : null
}

/** Số tiền gõ trên điện thoại: dấu chấm hay dấu phẩy là dấu thập phân, khoảng trắng được bỏ qua. `null`: không phải số tiền hợp lệ. */
export const parseAmount = (text: string): number | null => parseDecimal(text, AMOUNT)

export const parseWeightKg = (text: string): number | null => parseDecimal(text, WEIGHT)

export const parsePercent = (text: string): number | null => parseDecimal(text, SMALL_DECIMAL, 100)

export const parseHours = (text: string): number | null => parseDecimal(text, SMALL_DECIMAL, 24)

export const parseDays = (text: string): number | null => parseDecimal(text, SMALL_INTEGER, 31)

/** Ô số bắt buộc: chữ đọc không ra số là lỗi `message` ở chính ô đó. */
const numberField = (parse: (text: string) => number | null, message: RateFormError) =>
  z.string().transform((text, ctx) => {
    const value = parse(text)
    if (value !== null) return value
    ctx.addIssue({ code: 'custom', message })
    return z.NEVER
  })

export const amountField = numberField(parseAmount, 'amountInvalid')
export const percentField = numberField(parsePercent, 'percentInvalid')
export const hoursField = numberField(parseHours, 'hoursInvalid')
export const daysField = numberField(parseDays, 'daysInvalid')

type KpiInput = { readonly kpiTarget: string; readonly kpiBonus: string }
type KpiValues = { readonly kpiTargetKg: number | null; readonly kpiBonusVnd: number | null }

/**
 * Ô chỉ tiêu để trống là công ty không dùng KPI; có chỉ tiêu thì tiền thưởng bắt buộc. Máy chủ làm tròn tiền thưởng nên dưới nửa đồng là 0.
 * `null` khi có lỗi (đã ghi vào `ctx`).
 */
export function readKpi(value: KpiInput, ctx: z.RefinementCtx): KpiValues | null {
  if (value.kpiTarget.trim() === '') return { kpiTargetKg: null, kpiBonusVnd: null }
  const kpiTargetKg = parseWeightKg(value.kpiTarget)
  const kpiBonusVnd = parseAmount(value.kpiBonus)
  const issue = (path: keyof KpiInput, message: RateFormError) => ctx.addIssue({ code: 'custom', path: [path], message })
  const targetOk = kpiTargetKg !== null && kpiTargetKg > 0
  const bonusOk = kpiBonusVnd !== null && kpiBonusVnd >= 0.5
  if (!targetOk) issue('kpiTarget', 'targetInvalid')
  if (!bonusOk) issue('kpiBonus', value.kpiBonus.trim() === '' ? 'bonusRequired' : 'bonusInvalid')
  return targetOk && bonusOk ? { kpiTargetKg, kpiBonusVnd } : null
}

export const kpiShape = { kpiTarget: z.string(), kpiBonus: z.string() }

/** Form mức lương nhân viên kho. */
export const rateSchema = z.object({ baseSalary: amountField, ratePerKg: amountField, ...kpiShape }).transform((value, ctx) => {
  const kpi = readKpi(value, ctx)
  return kpi === null ? z.NEVER : { baseSalaryVnd: value.baseSalary, rateVndPerKg: value.ratePerKg, ...kpi }
})

export const baseSalarySchema = z.object({ baseSalary: amountField }).transform(({ baseSalary }) => ({ baseSalaryVnd: baseSalary }))

export type BaseSalaryFormInput = z.input<typeof baseSalarySchema>
export type BaseSalaryFormValues = z.output<typeof baseSalarySchema>

export const fieldText = (value: number | null | undefined) => (value === null || value === undefined ? '' : String(value))

/** Form mở với số của phiên bản gần nhất để quản lý chỉ sửa phần thay đổi. */
export function rateDefaults(rate: WarehousePayrollRate | undefined): z.input<typeof rateSchema> {
  return {
    baseSalary: fieldText(rate?.baseSalaryVnd),
    ratePerKg: fieldText(rate?.rateVndPerKg),
    kpiTarget: fieldText(rate?.kpiTargetKg),
    kpiBonus: fieldText(rate?.kpiBonusVnd),
  }
}

/** Phiên bản mới chỉ áp dụng từ tháng sau; công ty chưa có phiên bản nào thì được áp dụng ngay tháng này. */
export function earliestRatePeriod(rates: readonly unknown[], current: PayrollPeriodKey): PayrollPeriodKey {
  return rates.length === 0 ? current : shiftPayrollPeriod(current, 1)
}
