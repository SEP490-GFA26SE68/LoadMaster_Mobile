/**
 * Cửa sổ danh sách kiện đã có đủ trong máy (màn kho, tài xế: chuyến hàng trăm kiện). Lúc mở hiện 10 kiện; lướt xuống thì thêm 10;
 * kéo lên lại thấy các kiện vừa hiện. Thuần, không React.
 */
export const PAGE_SIZE = 10

export type ListWindow<T> = {
  readonly items: readonly T[]
  /** Số kiện đang hiện, đã kẹp trong [0, total] */
  readonly shown: number
  readonly total: number
  readonly hasMore: boolean
}

export function listWindow<T>(list: readonly T[], requested: number): ListWindow<T> {
  const total = list.length
  const shown = total === 0 ? 0 : Math.min(Math.max(0, Math.floor(requested) || 0), total)
  return { items: list.slice(0, shown), shown, total, hasMore: shown < total }
}

/** Số kiện cần hiện để dòng `index` (đếm từ 0) nằm trong cửa sổ — làm tròn lên bội của `size`. */
export function shownToInclude(index: number, size = PAGE_SIZE): number {
  if (index < 0) return size
  return Math.ceil((index + 1) / size) * size
}
