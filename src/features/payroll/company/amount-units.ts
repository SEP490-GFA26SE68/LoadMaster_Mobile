import type { useFormat, useT } from '@/lib/i18n'

import { decimalText, percentText } from '../payroll-number'
import { parseDong } from './person-forms'
import { parseAmount, parseDays, parseHours, parsePercent, parseWeightKg } from './rate-form'

/** Đơn vị của một ô số: `vnd` nhận phần lẻ như máy chủ, `dong` chỉ nhận số nguyên đồng. */
export type AmountUnit = 'vnd' | 'dong' | 'kg' | 'percent' | 'hours' | 'days'

type Format = ReturnType<typeof useFormat>

type UnitSpec = {
  readonly parse: (text: string) => number | null
  /** Số vừa gõ đọc lại kèm đơn vị. */
  readonly readback: (value: number, format: Format, t: ReturnType<typeof useT>) => string
}

const currency = (value: number, format: Format) => format.currency(value)

export const AMOUNT_UNITS: Readonly<Record<AmountUnit, UnitSpec>> = {
  vnd: { parse: parseAmount, readback: currency },
  dong: { parse: parseDong, readback: currency },
  kg: { parse: parseWeightKg, readback: (value, format) => format.weight(value) },
  percent: { parse: parsePercent, readback: (value, format) => percentText(format, value) },
  hours: { parse: parseHours, readback: (value, format, t) => t('payroll.company.units.hours', { value: decimalText(format, value) }) },
  days: { parse: parseDays, readback: (value, format, t) => t('payroll.company.units.days', { value: format.integer(value) }) },
}
