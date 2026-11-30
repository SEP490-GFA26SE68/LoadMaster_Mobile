/**
 * Phiếu xin chuyến còn chờ điều phối viên quyết định. Trên điện thoại chỉ để xem: duyệt và từ chối là việc của điều phối viên trên web.
 * Mốc giờ là ISO; phần máy chủ để trống là `null`, màn nói rõ là chưa có.
 */
export type PendingTripClaim = {
  readonly id: string
  /** Mã chuyến dùng để mở chi tiết: mã chữ (`TRIP-0041`), chuyến chưa có mã thì là mã số của máy chủ. */
  readonly tripId: string
  readonly tripName: string | null
  readonly departureAt: string | null
  readonly origin: string | null
  readonly stopCount: number
  readonly driverName: string
  readonly driverPhone: string | null
  /** Lời nhắn tài xế ghi kèm phiếu. */
  readonly note: string | null
  readonly sentAt: string
}
