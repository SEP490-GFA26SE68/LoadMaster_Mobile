/**
 * Tờ **soạn / xếp / dỡ cả điểm** (nút phụ, không thay tờ đối chiếu từng kiện): một nhãn của điểm giao thì kho soạn hết kiện còn lại của
 * điểm đó, hoặc xếp hết dải kiện cùng điểm đứng đầu hàng chờ (F-13), tài xế dỡ hết kiện của điểm đang giao.
 */

/** Kiện chưa xong của điểm `stop`, giữ nguyên thứ tự `items`. */
export function remainingOfStop<T>(items: readonly T[], stopOf: (item: T) => number | null | undefined, stop: number): T[] {
  return items.filter((item) => stopOf(item) === stop)
}

/**
 * Dải kiện cùng điểm `stop` đứng đầu `pending` (thứ tự xếp). Rỗng khi kiện kế tiếp thuộc điểm khác — chưa tới lượt điểm này.
 */
export function consecutiveOfStop<T>(pending: readonly T[], stopOf: (item: T) => number | null | undefined, stop: number): T[] {
  const result: T[] = []
  for (const item of pending) {
    if (stopOf(item) !== stop) break
    result.push(item)
  }
  return result
}

/**
 * Mã gửi lên nguồn khi đối chiếu hộ một kiện: quét dùng mã QR (không thì mã vạch); gõ mã dùng mã của bên gửi (không thì mã QR).
 */
export function sendCodeOf(
  label: { readonly qrToken?: string | null; readonly barcode?: string | null; readonly packageCode?: string | null },
  method: 'QR' | 'CODE',
): string | undefined {
  const qr = label.qrToken?.trim() || undefined
  const barcode = label.barcode?.trim() || undefined
  const packageCode = label.packageCode?.trim() || undefined
  return method === 'CODE' ? (packageCode ?? qr ?? barcode) : (qr ?? barcode ?? packageCode)
}
