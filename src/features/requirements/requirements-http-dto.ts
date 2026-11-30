import { REQUIREMENT_PRIORITIES, REQUIREMENT_STATUSES } from '@/lib/mock-db'
import { isoFromBackend, required } from '@/lib/office-backend'

import type { RequirementDetail, RequirementItem } from './requirements-model'

/** `DeliveryRequirementResponse` của máy chủ, phần màn đọc. Mốc giờ là `LocalDateTime` giờ Việt Nam. */
export type RequirementDto = {
  readonly id: number
  readonly customerName?: string | null
  readonly destination: string
  readonly deadline: string
  readonly priority: string
  readonly status: string
  readonly expectedPackageCount?: number | null
  readonly packageIds?: readonly number[] | null
  readonly note?: string | null
  /** Kho đã bỏ kiện của yêu cầu khỏi chuyến (thiếu, hỏng); máy chủ cũ không trả. */
  readonly droppedPackageCount?: number | null
  readonly shortDelivered?: boolean | null
  readonly tripId?: number | null
  readonly tripCode?: string | null
  readonly createdAt: string
}

const text = (value: string | null | undefined) => value?.trim() || null

/**
 * Trạng thái hiển thị, như web: yêu cầu còn trong chuyến mà kho đã bỏ kiện của nó là "Giao thiếu" (máy chủ chỉ ghi trạng thái gốc kèm cờ).
 */
export function requirementStatusOf(dto: Pick<RequirementDto, 'status' | 'shortDelivered' | 'tripId'>) {
  const stored = required(REQUIREMENT_STATUSES, dto.status)
  const inTrip = dto.tripId !== null && dto.tripId !== undefined
  return dto.shortDelivered === true && inTrip ? 'PARTIAL' : stored
}

export function requirementItemOf(dto: RequirementDto): RequirementItem {
  return {
    id: String(dto.id),
    destinationName: dto.destination,
    address: null,
    customerName: text(dto.customerName),
    deadline: isoFromBackend(dto.deadline),
    priority: required(REQUIREMENT_PRIORITIES, dto.priority),
    status: requirementStatusOf(dto),
    packageCount: dto.packageIds?.length ?? 0,
    tripId: text(dto.tripCode),
  }
}

export function requirementDetailOf(dto: RequirementDto): RequirementDetail {
  return {
    ...requirementItemOf(dto),
    note: text(dto.note),
    expectedPackageCount: dto.expectedPackageCount ?? null,
    droppedPackageCount: dto.droppedPackageCount ?? 0,
    packageIds: (dto.packageIds ?? []).map(String),
    createdAt: isoFromBackend(dto.createdAt),
  }
}
