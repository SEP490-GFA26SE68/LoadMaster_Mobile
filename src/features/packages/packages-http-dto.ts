import { roundCm, roundKg } from '@/domain/geometry'
import { HANDLING_CLASSES, type HandlingClass } from '@/domain/models'
import { PACKAGE_FLAGS, type PackageStatus } from '@/lib/mock-db'
import { decimalOf } from '@/lib/office-backend'

import type { PackageDetail, PackageItem, PackageRules } from './packages-model'

/*
 * `PackageResponse` của máy chủ (`GET /api/packages`, `GET /api/packages/{id}`) và phép đổi sang kiểu của app, như `package-pool-dto.ts` của
 * web. Chỉ lớp http của kho kiện và của yêu cầu giao import file này.
 */

/** Kích thước cm, khối lượng kg; `BigDecimal` ra JSON là số hoặc chuỗi. */
export type PackageDto = {
  readonly id: number
  readonly orderId?: number | null
  readonly packageTypeId?: number | null
  readonly packageTypeName?: string | null
  readonly packageCode?: string | null
  readonly packageName?: string | null
  readonly trackingBarcode?: string | null
  readonly qrToken?: string | null
  readonly actualLength?: number | string | null
  readonly actualWidth?: number | string | null
  readonly actualHeight?: number | string | null
  readonly actualWeightKg?: number | string | null
  readonly handlingClass?: string | null
  readonly destination?: string | null
  readonly note?: string | null
  readonly status?: string | null
  readonly flag?: string | null
  readonly deliveryRequirementId?: number | null
  readonly customerName?: string | null
  readonly uprightOnly?: boolean | null
  readonly stackable?: boolean | null
  readonly fragilityLevel?: number | string | null
  readonly maxTopLoadKg?: number | string | null
}

/** Trạng thái của máy chủ → của app; kiện đã huỷ (`CANCELLED`) không có ở kho kiện của app. */
export const PACKAGE_STATUS_OF: Readonly<Record<string, PackageStatus>> = {
  PENDING: 'IMPORTED',
  PLANNED: 'ASSIGNED',
  LOADED: 'LOADED',
  DELIVERED: 'DELIVERED',
  RETURNED: 'RETURNED',
}

export const textOf = (value: string | null | undefined): string | null => value?.trim() || null

function handlingClassOf(value: string | null | undefined): HandlingClass {
  const code = value?.trim().toUpperCase()
  return HANDLING_CLASSES.find((item) => item === code) ?? 'STANDARD'
}

/** Kiện của màn từ kiện của máy chủ; trạng thái app không có thì `null` — nơi gọi bỏ dòng đó. */
export function packageItemOf(dto: PackageDto): PackageItem | null {
  const status = PACKAGE_STATUS_OF[dto.status ?? '']
  if (status === undefined) return null
  const id = String(dto.id)
  return {
    id,
    packageCode: textOf(dto.packageCode) ?? id,
    name: textOf(dto.packageName),
    lengthCm: roundCm(decimalOf(dto.actualLength) ?? 0),
    widthCm: roundCm(decimalOf(dto.actualWidth) ?? 0),
    heightCm: roundCm(decimalOf(dto.actualHeight) ?? 0),
    weightKg: roundKg(decimalOf(dto.actualWeightKg) ?? 0),
    handlingClass: handlingClassOf(dto.handlingClass),
    destination: textOf(dto.destination) ?? '',
    status,
    flags: PACKAGE_FLAGS.filter((flag) => flag === dto.flag),
    typeName: textOf(dto.packageTypeName),
    customerName: textOf(dto.customerName),
    requirementId: dto.deliveryRequirementId === null || dto.deliveryRequirementId === undefined ? null : String(dto.deliveryRequirementId),
  }
}

const rulesOf = (dto: PackageDto): PackageRules => ({
  uprightOnly: dto.uprightOnly ?? null,
  stackable: dto.stackable ?? null,
  fragilityLevel: decimalOf(dto.fragilityLevel),
  maxTopLoadKg: decimalOf(dto.maxTopLoadKg),
})

/** Chi tiết kiện; máy chủ không trả chuyến của kiện ở lượt đọc này nên không có `trip`. */
export function packageDetailOf(dto: PackageDto): PackageDetail | null {
  const item = packageItemOf(dto)
  if (item === null) return null
  return {
    ...item,
    typeId: dto.packageTypeId === null || dto.packageTypeId === undefined ? null : String(dto.packageTypeId),
    rules: rulesOf(dto),
    qrToken: textOf(dto.qrToken),
    barcode: textOf(dto.trackingBarcode),
    note: textOf(dto.note),
  }
}
