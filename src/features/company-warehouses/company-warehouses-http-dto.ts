import { decimalOf } from '@/lib/office-backend'

import type { CompanyWarehouse, WarehouseLocation, WarehouseStaff } from './company-warehouses-model'

/** `CompanyWarehouseResponse` — phần màn Kho bãi đọc. */
export type CompanyWarehouseDto = {
  readonly id: number
  readonly warehouseName: string
  readonly address: string | null
  readonly latitude: number | string | null
  readonly longitude: number | string | null
  readonly isDefault: boolean
  readonly isActive: boolean
}

/** `WarehouseStaffAssignmentResponse`: `active = false` là phân công đã thu hồi. */
export type WarehouseStaffDto = {
  readonly userId: number
  readonly fullName: string
  readonly status: string
  readonly active: boolean
}

/** Toạ độ dùng để chỉ đường: thiếu một số hay ngoài vĩ độ / kinh độ thì coi như kho chưa có toạ độ. */
function locationOf({ latitude, longitude }: CompanyWarehouseDto): WarehouseLocation | null {
  const lat = decimalOf(latitude)
  const lng = decimalOf(longitude)
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { lat, lng }
}

export function companyWarehouseOf(dto: CompanyWarehouseDto): CompanyWarehouse {
  return {
    id: String(dto.id),
    name: dto.warehouseName.trim(),
    address: dto.address?.trim() ?? '',
    location: locationOf(dto),
    isDefault: dto.isDefault,
    isActive: dto.isActive,
  }
}

export function warehouseStaffOf(dto: WarehouseStaffDto): WarehouseStaff {
  return { id: String(dto.userId), name: dto.fullName.trim(), accountActive: dto.status === 'ACTIVE' }
}
