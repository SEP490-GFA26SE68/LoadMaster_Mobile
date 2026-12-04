import { decimalOf, optionalIso, pick, required } from '@/lib/office-backend'
import { parseVehicleBodyStyle } from '@/types/vehicle-body-style'

import {
  countObstacles,
  OBSTACLE_TYPES,
  type VehicleDetail,
  type VehicleFacts,
  type VehicleItem,
  type VehicleTypeOption,
} from './fleet-model'

/* DTO của máy chủ cho màn Đội xe (`VehicleResponse`, `VehicleTypeResponse`, `TripVehicleConfigResponse`); không ra khỏi lớp http. */

type Decimal = number | string | null

const STATUS = { AVAILABLE: 'available', IN_TRIP: 'in_use', MAINTENANCE: 'maintenance', RETIRED: 'retired' } as const
const BACKEND_STATUSES = ['AVAILABLE', 'IN_TRIP', 'MAINTENANCE', 'RETIRED'] as const

/** Trạng thái của app → `status` của máy chủ. */
export const BACKEND_STATUS = {
  available: 'AVAILABLE',
  in_use: 'IN_TRIP',
  maintenance: 'MAINTENANCE',
  retired: 'RETIRED',
} as const satisfies Record<VehicleItem['status'], (typeof BACKEND_STATUSES)[number]>

export type VehicleDto = {
  readonly id: number
  readonly name: string | null
  readonly licensePlate: string | null
  readonly vehicleTypeId: number | null
  readonly vehicleTypeName: string | null
  readonly status: string
  readonly maintenanceNote?: string | null
  readonly maintenanceSince?: string | null
  readonly currentTripId?: number | null
  readonly currentTripCode?: string | null
}

export type VehicleTypeDto = {
  readonly id: number
  readonly name: string
  readonly maxPayloadKg?: Decimal
}

export type VehicleConfigDto = {
  readonly innerLength: number
  readonly innerWidth: number
  readonly innerHeight: number
  readonly doorWidth: number | null
  readonly doorHeight: number | null
  readonly maxPayloadKg: Decimal
  readonly frontAxleLimitKg: Decimal
  readonly rearAxleLimitKg: Decimal
  readonly frontAxleX: Decimal
  readonly rearAxleX: Decimal
  readonly emptyFrontAxleLoadKg: Decimal
  readonly emptyRearAxleLoadKg: Decimal
  readonly obstacles: readonly { readonly type: string }[] | null
  readonly bodyStyle?: string | null
}

/** Giới hạn có nghĩa là số lớn hơn 0. */
function positiveOf(value: Decimal | undefined): number | null {
  const number = decimalOf(value)
  return number !== null && number > 0 ? number : null
}

/** "Tên xe · biển số" như tên xe của kho mẫu. */
function vehicleLabel(dto: VehicleDto): string {
  const name = dto.name?.trim() ?? ''
  const plate = dto.licensePlate?.trim() ?? ''
  return name && plate && name !== plate ? `${name} · ${plate}` : name || plate
}

/** `payloadKg` ghép từ loại xe: máy chủ không trả tải trọng ở xe. */
export function vehicleItemOf(dto: VehicleDto, payloadKg: number | null): VehicleItem {
  const status = STATUS[required(BACKEND_STATUSES, dto.status)]
  const since = status === 'maintenance' ? optionalIso(dto.maintenanceSince) : undefined
  return {
    id: String(dto.id),
    name: vehicleLabel(dto),
    status,
    typeName: dto.vehicleTypeName?.trim() || null,
    payloadKg,
    tripId: status === 'in_use' ? dto.currentTripCode?.trim() || (dto.currentTripId == null ? null : String(dto.currentTripId)) : null,
    maintenance: since === undefined ? null : { note: dto.maintenanceNote?.trim() ?? '', since },
  }
}

export const payloadOf = (dto: VehicleTypeDto): number | null => positiveOf(dto.maxPayloadKg)

export const vehicleTypeOf = (dto: VehicleTypeDto): VehicleTypeOption => ({ id: String(dto.id), name: dto.name.trim() })

/** Máy chủ luôn mô tả hai nhóm trục; thiếu vị trí hay tải rỗng của một nhóm thì coi như chưa khai trục. */
function hasAxles(dto: VehicleConfigDto): boolean {
  const front = decimalOf(dto.frontAxleX)
  const rear = decimalOf(dto.rearAxleX)
  const emptyFront = decimalOf(dto.emptyFrontAxleLoadKg)
  const emptyRear = decimalOf(dto.emptyRearAxleLoadKg)
  if (front === null || rear === null || emptyFront === null || emptyRear === null) return false
  return rear > front && emptyFront >= 0 && emptyRear >= 0
}

function factsOf(dto: VehicleConfigDto): VehicleFacts {
  const doorWidth = positiveOf(dto.doorWidth)
  const doorHeight = positiveOf(dto.doorHeight)
  return {
    lengthCm: dto.innerLength,
    widthCm: dto.innerWidth,
    heightCm: dto.innerHeight,
    door: doorWidth === null || doorHeight === null ? null : { widthCm: doorWidth, heightCm: doorHeight },
    // Máy chủ không có khoảng hở
    clearanceCm: null,
    axleCount: hasAxles(dto) ? 2 : null,
    frontLimitKg: positiveOf(dto.frontAxleLimitKg),
    rearLimitKg: positiveOf(dto.rearAxleLimitKg),
    obstacles: countObstacles((dto.obstacles ?? []).map(({ type }) => pick(OBSTACLE_TYPES, type) ?? 'OTHER')),
    bodyStyle: parseVehicleBodyStyle(dto.bodyStyle) ?? null,
  }
}

export const vehicleDetailOf = (dto: VehicleDto, config: VehicleConfigDto): VehicleDetail => ({
  ...vehicleItemOf(dto, positiveOf(config.maxPayloadKg)),
  facts: factsOf(config),
})
