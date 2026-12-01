import type { RequirementPriority, RequirementStatus } from '@/lib/mock-db'

/** Tìm và lọc của danh sách yêu cầu giao; `null` là mọi giá trị. */
export type RequirementFilters = {
  readonly search: string
  readonly status: RequirementStatus | null
  readonly priority: RequirementPriority | null
}

/** Một yêu cầu giao ở danh sách. */
export type RequirementItem = {
  readonly id: string
  readonly destinationName: string
  /** Địa chỉ khi khác tên điểm đến (máy chủ chỉ lưu một dòng điểm đến). */
  readonly address: string | null
  readonly customerName: string | null
  /** Hạn giao, ISO 8601. */
  readonly deadline: string
  readonly priority: RequirementPriority
  readonly status: RequirementStatus
  readonly packageCount: number
  /** Chuyến đang giữ yêu cầu: mã chuyến ở cả hai nguồn. */
  readonly tripId: string | null
}

export type RequirementDetail = RequirementItem & {
  readonly note: string | null
  /** Số kiện điều phối viên dự kiến lúc lập; `null` là không khai. */
  readonly expectedPackageCount: number | null
  /** Kiện kho đã bỏ khỏi chuyến (thiếu lúc soạn, hỏng lúc xếp). */
  readonly droppedPackageCount: number
  readonly packageIds: readonly string[]
  readonly createdAt: string
}

/** Việc màn làm được với nguồn đang dùng. */
export type RequirementsCapabilities = {
  /** Trạng thái lọc được: máy chủ chưa suy "Đã giao" khi lọc nên không có ô đó. */
  readonly statuses: readonly RequirementStatus[]
  /** Chạm chuyến mở Chi tiết chuyến: chỉ khi màn chuyến đọc cùng nguồn. */
  readonly tripLinks: boolean
}
