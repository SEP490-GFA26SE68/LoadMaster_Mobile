/**
 * Số gõ trên bàn phím điện thoại: dấu chấm hay dấu phẩy là dấu thập phân, khoảng trắng được bỏ qua. `pattern` giới hạn số chữ số; `null` là
 * không đọc được, hoặc lớn hơn `max`.
 */
export function parseDecimal(text: string, pattern: RegExp, max = Infinity): number | null {
  const plain = text.replace(/\s/g, '').replace(',', '.')
  return pattern.test(plain) && Number(plain) <= max ? Number(plain) : null
}

/** Giá trị mở sẵn của ô số; chưa có số là ô trống. */
export const decimalText = (value: number | null | undefined) => (value === null || value === undefined ? '' : String(value))
