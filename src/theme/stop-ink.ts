import { stopForegroundToken } from '@/lib/stops'

import { colors } from './tokens'

/**
 * Màu chữ đặt lên màu điểm giao: trắng ở điểm 5 và 8, tối ở điểm khác, giống nhau ở hai bảng màu. Thay cho `stopForeground` chép từ web — nó
 * trả `var(--…)` của CSS, app không hiểu.
 */
export const stopInk = (stop: number): string => (stopForegroundToken(stop) === '--bg' ? colors.onStopLight : colors.onStopDark)
