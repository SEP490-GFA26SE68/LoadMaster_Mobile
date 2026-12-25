/** Điểm giao đứng ở chỗ mới trong bản đang sắp: số thứ tự của chỗ đó, và số cũ nếu điểm đã bị dời (`was`). */
export type ArrangedStop<T> = T & { readonly was?: number }

/**
 * Các điểm giao theo thứ tự đang sắp ở màn, đánh số lại từ 1. Chưa sắp gì thì đúng bằng thứ tự đang lưu và không điểm nào mang `was`.
 * Mã không có trong danh sách thì bỏ qua: chuyến vừa bớt điểm, bản sắp dở còn giữ mã cũ.
 */
export function arrangedStops<T extends { readonly id: string; readonly number: number }>(
  stops: readonly T[],
  ids: readonly string[],
): ArrangedStop<T>[] {
  const byId = new Map(stops.map((stop) => [stop.id, stop]))
  return ids
    .flatMap((id) => byId.get(id) ?? [])
    .map((stop, index) => (stop.number === index + 1 ? stop : { ...stop, number: index + 1, was: stop.number }))
}
