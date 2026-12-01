import type { ServerPlacement } from '@/features/warehouse/warehouse-server-model'

/** Phương án đã duyệt mới nhất của một chuyến. */
export type ApprovedTripPlan = {
  readonly id: string
  /** Chuyến đổi sau khi tối ưu (đổi xe, đưa hay gỡ yêu cầu giao): bản này không còn dùng được. */
  readonly stale: boolean
  /** Kiện theo thứ tự xếp. */
  readonly placements: readonly ServerPlacement[]
  /** Phương án ở dạng bản nhúng khung 3D đọc; `null` khi không dựng được khung: phương án lỗi thời, hoặc máy chủ không trả cấu hình xe. */
  readonly session: Readonly<Record<string, unknown>> | null
}

export type TripPlan = {
  readonly code: string
  /** "Tên xe · biển số" của xe phương án được tính cho; rỗng khi chuyến chưa gán xe. */
  readonly vehicle: string
  /** `null`: chuyến chưa có phương án nào được duyệt. */
  readonly plan: ApprovedTripPlan | null
}
