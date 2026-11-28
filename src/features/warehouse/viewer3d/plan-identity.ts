import type { ServerLoadingSession } from '../warehouse-server-model'

/**
 * Khoá hình học của phương án đã duyệt: phương án, phiên xếp, lòng thùng và chỗ, cỡ, thứ tự của từng kiện. Hai lần đọc khác khoá là điều
 * phối viên đã duyệt lại hay phiên đã đổi — kiện đang chọn có thể không còn ở chỗ cũ. Tiến độ của phiên (kết quả từng kiện, xác nhận tay)
 * không vào khoá.
 */
export function planIdentity(session: ServerLoadingSession): string {
  return JSON.stringify([
    session.loadPlanId,
    session.executionId,
    session.box,
    session.placements.map((p) => [p.id, p.packageId, p.sequence, p.stopSequence, p.x, p.y, p.z, p.lengthCm, p.widthCm, p.heightCm]),
  ])
}
