import { useEffect, useState } from 'react'

/** Ô tìm hỏi máy chủ sau chừng này từ phím cuối: gõ một từ không thành một loạt lượt đọc. */
export const SEARCH_DELAY_MS = 400

/** Giá trị theo sau `value` một khoảng: đổi liên tiếp thì chỉ lần cuối được dùng. */
export function useDebouncedValue<T>(value: T, delayMs: number = SEARCH_DELAY_MS): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return settled
}
