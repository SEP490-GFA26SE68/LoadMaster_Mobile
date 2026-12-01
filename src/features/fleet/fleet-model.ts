import type { VehicleConfig } from '@/domain/models'
import type { VehicleStatus } from '@/lib/mock-db'
import type { VehicleBodyStyle } from '@/types/vehicle-body-style'

/*
 * Mô hình của màn Đội xe trên app (như `/doi-xe` của web), chỉ để xem. Đơn vị cm / kg như cả app; số nguồn không khai là `null` và màn bỏ
 * dòng đó — không điền 0.
 */

export const VEHICLE_STATUSES = ['available', 'in_use', 'maintenance', 'retired'] as const satisfies readonly VehicleStatus[]

export type ObstacleType = VehicleConfig['obstacles'][number]['type']

/** Thứ tự hiện của vật cản trong thùng. */
export const OBSTACLE_TYPES = ['WHEEL_ARCH', 'COOLING_UNIT', 'PARTITION', 'RESERVED_ZONE', 'OTHER'] as const satisfies readonly ObstacleType[]

/** Một xe ở danh sách. `name` là "Tên · biển số". */
export type VehicleItem = {
  readonly id: string
  readonly name: string
  readonly status: VehicleStatus
  readonly typeName: string | null
  readonly payloadKg: number | null
  /** Chuyến đang dùng xe; chỉ khi xe đang phục vụ chuyến. */
  readonly tripId: string | null
  /** Lần bảo dưỡng đang mở; chỉ khi xe đang bảo dưỡng và nguồn có mốc bắt đầu. `note` rỗng là không có ghi chú. */
  readonly maintenance: { readonly note: string; readonly since: string } | null
}

/** Thông số xe đã khai. */
export type VehicleFacts = {
  readonly lengthCm: number
  readonly widthCm: number
  readonly heightCm: number
  readonly door: { readonly widthCm: number; readonly heightCm: number } | null
  readonly clearanceCm: number | null
  readonly axleCount: number | null
  readonly frontLimitKg: number | null
  readonly rearLimitKg: number | null
  readonly obstacles: readonly { readonly type: ObstacleType; readonly count: number }[]
  readonly bodyStyle: VehicleBodyStyle | null
}

export type VehicleDetail = VehicleItem & { readonly facts: VehicleFacts }

export type VehicleTypeOption = { readonly id: string; readonly name: string }

export type FleetFilters = {
  readonly search: string
  readonly status: VehicleStatus | null
  readonly typeId: string | null
}

export type FleetCapabilities = {
  /** Mã chuyến ở màn Đội xe mở được Chi tiết chuyến: màn chuyến đọc cùng nguồn. */
  readonly tripLinks: boolean
}

/** Đếm vật cản theo loại, theo `OBSTACLE_TYPES`; loại không có thì không có dòng. */
export function countObstacles(types: readonly ObstacleType[]): VehicleFacts['obstacles'] {
  return OBSTACLE_TYPES.map((type) => ({ type, count: types.filter((value) => value === type).length })).filter(({ count }) => count > 0)
}
