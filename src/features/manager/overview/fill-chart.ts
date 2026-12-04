import type { DashboardSummary } from '../dashboard-summary'

/** Số đo và phép chọn ngày của biểu đồ "Lấp đầy theo ngày" — hàm thuần, không biết gì về giao diện. */

type FillDays = DashboardSummary['fillByDay']

/** Cột hẹp nhất còn chạm và nhìn được; kỳ dài hơn thì biểu đồ cuộn ngang. */
export const MIN_COLUMN = 8

/** Vạch rộng nhất: kỳ ngắn không biến thành những khối to. */
export const MAX_BAR = 24

/** Khoảng hở giữa hai vạch liền nhau. */
const BAR_GAP = 2

/** Chỗ cho một nhãn "14/09". */
const LABEL_WIDTH = 48

export function columnWidth(plotWidth: number, count: number): number {
  return Math.max(MIN_COLUMN, plotWidth / Math.max(1, count))
}

export function barWidth(column: number): number {
  return Math.min(MAX_BAR, column - BAR_GAP)
}

/** Cứ mấy cột thì ghi một nhãn ngày. */
export function labelStep(column: number): number {
  return Math.ceil(LABEL_WIDTH / column)
}

function isFilled(days: FillDays, index: number): boolean {
  return days[index]?.averagePercent != null
}

export function hasFill(days: FillDays): boolean {
  return lastFilled(days) !== null
}

export function lastFilled(days: FillDays): number | null {
  return nextFilled(days, days.length, -1)
}

/** Ngày có số kế tiếp về phía trước (−1) hay phía sau (1); hết thì `null`. */
export function nextFilled(days: FillDays, index: number, direction: 1 | -1): number | null {
  for (let next = index + direction; next >= 0 && next < days.length; next += direction) {
    if (isFilled(days, next)) return next
  }
  return null
}

/** Ngày có số gần chỗ chạm nhất; cách đều hai bên thì lấy ngày sau. */
export function columnAt(days: FillDays, x: number, column: number): number | null {
  const touched = Math.min(days.length - 1, Math.max(0, Math.floor(x / column)))
  if (isFilled(days, touched)) return touched
  const before = nextFilled(days, touched, -1)
  const after = nextFilled(days, touched, 1)
  if (before === null || after === null) return after ?? before
  return touched - before < after - touched ? before : after
}
