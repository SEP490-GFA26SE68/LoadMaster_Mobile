import { addDays } from '@/lib/mock-db'

import { isIsoDate, type DateRange } from '../dashboard-period'

/**
 * Hai ô ngày của kỳ tuỳ chọn, gõ tay `dd/MM/yyyy` (bản web dùng ô ngày của trình duyệt). Hàm thuần: chữ đang gõ → ngày `YYYY-MM-DD`
 * hoặc mã lỗi của từng ô để form dịch. Kỳ ngược không tự đảo như trên URL của web: người dùng thấy lỗi ngay ở ô.
 */

/** Máy chủ chỉ đọc kỳ tới chừng này ngày, tính cả hai đầu. */
export const MAX_PERIOD_DAYS = 366

export type PeriodInputError = 'invalid' | 'reversed' | 'tooLong'

export type PeriodParse =
  | { readonly range: DateRange }
  | { readonly errors: { readonly from?: PeriodInputError; readonly to?: PeriodInputError } }

/** Nhận cả dấu chấm, gạch ngang và ngày, tháng một chữ số. */
const DATE = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/

export function parsePeriodDate(text: string): string | null {
  const match = DATE.exec(text.trim())
  if (match === null) return null
  const [, day = '', month = '', year = ''] = match
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  return isIsoDate(iso) ? iso : null
}

/** Chữ của ô cho một ngày `YYYY-MM-DD`. */
export function periodDateText(iso: string): string {
  return iso.split('-').reverse().join('/')
}

export function parsePeriod(fromText: string, toText: string): PeriodParse {
  const from = parsePeriodDate(fromText)
  const to = parsePeriodDate(toText)
  if (from === null || to === null) {
    return { errors: { ...(from === null ? { from: 'invalid' as const } : {}), ...(to === null ? { to: 'invalid' as const } : {}) } }
  }
  if (from > to) return { errors: { to: 'reversed' } }
  if (to >= addDays(from, MAX_PERIOD_DAYS)) return { errors: { to: 'tooLong' } }
  return { range: { from, to } }
}
