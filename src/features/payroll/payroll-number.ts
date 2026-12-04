import type { Formatter } from '@/lib/format'

/** Số tối đa hai chữ số thập phân, không thêm số 0 thừa: 15 → "15", 15.5 → "15,5", 15.25 → "15,25". */
export function decimalText(format: Pick<Formatter, 'integer' | 'lengthValue' | 'ratio'>, value: number): string {
  const hundredths = Math.round(value * 100)
  if (hundredths % 100 === 0) return format.integer(value)
  return hundredths % 10 === 0 ? format.lengthValue(value) : format.ratio(value)
}

/** Phần trăm của mức lương (0–100) đúng như đã lưu: 15.25 → "15,25%". */
export function percentText(format: Pick<Formatter, 'integer' | 'lengthValue' | 'ratio'>, value: number): string {
  return `${decimalText(format, value)}%`
}
