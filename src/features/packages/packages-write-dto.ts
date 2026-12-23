import { roundCm, roundKg } from '@/domain/geometry'
import { decimalOf, optionalIso } from '@/lib/office-backend'

import { textOf } from './packages-http-dto'
import {
  FRAGILE_LEVEL_MIN,
  type NewPackages,
  type PackageFields,
  type PackageRuleFields,
  type PackageTypeOption,
  type PendingRequirement,
} from './packages-model'

/*
 * Thân lệnh thêm, sửa kiện (`PackageRequest`) và hai danh sách của form: loại kiện (`PackageTypeResponse`), yêu cầu giao còn chờ
 * (`DeliveryRequirementResponse`). Chỉ `packages-http.ts` import file này.
 */

export type PackageTypeOptionDto = {
  readonly id: number
  readonly name?: string | null
  readonly length?: number | null
  readonly width?: number | null
  readonly height?: number | null
  readonly weightKg?: number | string | null
  readonly maxStackingWeightKg?: number | string | null
  readonly isFragile?: boolean | null
}

export type PendingRequirementDto = {
  readonly id: number
  readonly customerName?: string | null
  readonly destination?: string | null
  readonly deadline?: string | null
  readonly status?: string | null
  readonly expectedPackageCount?: number | null
  readonly receivedPackageCount?: number | null
  readonly tripId?: number | null
}

export const packageTypeOptionOf = (dto: PackageTypeOptionDto): PackageTypeOption => ({
  id: String(dto.id),
  name: textOf(dto.name) ?? String(dto.id),
  lengthCm: roundCm(dto.length ?? 0),
  widthCm: roundCm(dto.width ?? 0),
  heightCm: roundCm(dto.height ?? 0),
  weightKg: roundKg(decimalOf(dto.weightKg) ?? 0),
  fragile: dto.isFragile ?? false,
  maxStackWeightKg: decimalOf(dto.maxStackingWeightKg),
})

/** Yêu cầu không nhận kiện mới (đã vào chuyến, đã giao) thì `null` — nơi gọi bỏ dòng đó. */
export function pendingRequirementOf(dto: PendingRequirementDto): PendingRequirement | null {
  if (dto.status !== 'PENDING' || (dto.tripId !== null && dto.tripId !== undefined)) return null
  return {
    id: String(dto.id),
    customerName: textOf(dto.customerName),
    destination: textOf(dto.destination) ?? '',
    deadline: optionalIso(dto.deadline) ?? null,
    expectedCount: dto.expectedPackageCount ?? null,
    receivedCount: dto.receivedPackageCount ?? 0,
  }
}

/** "Hàng dễ vỡ" đi thành mức 3 / 0. Các luật form không hỏi (số lớp, ưu tiên, bắt buộc xếp…) không gửi: máy chủ giữ giá trị đang lưu. */
const ruleRequest = ({ uprightOnly, fragile, maxTopLoadKg }: PackageRuleFields) => ({
  uprightOnly,
  ...(fragile === undefined ? {} : { fragilityLevel: fragile ? FRAGILE_LEVEL_MIN : 0 }),
  ...(maxTopLoadKg === undefined ? {} : { maxTopLoadKg }),
})

/** Máy chủ giữ nguyên tên hàng, ghi chú khi nhận `null`: ô để trống gửi chuỗi rỗng. Kiện có loại thì máy chủ lấy kích thước của loại. */
function packageRequest({ packageCode, name, typeId, size, weightKg, handlingClass, destination, note, rules }: PackageFields) {
  return {
    packageTypeId: typeId === null ? null : Number(typeId),
    packageCode: packageCode.trim(),
    packageName: name?.trim() ?? '',
    actualLength: size?.lengthCm ?? null,
    actualWidth: size?.widthCm ?? null,
    actualHeight: size?.heightCm ?? null,
    actualWeightKg: weightKg,
    handlingClass,
    destination: destination.trim(),
    note: note?.trim() ?? '',
    ...(rules === null ? {} : ruleRequest(rules)),
  }
}

export const createRequest = ({ quantity, requirementId, ...fields }: NewPackages) => ({
  ...packageRequest(fields),
  deliveryRequirementId: requirementId === null ? null : Number(requirementId),
  orderId: null,
  quantity,
})

/** Máy chủ bỏ đơn hàng khỏi kiện khi nhận `orderId: null` nên luôn gửi lại đơn đang giữ kiện. */
export const updateRequest = (fields: PackageFields, orderId: number | null) => ({
  ...packageRequest(fields),
  ...(fields.clearFields?.length ? { clearFields: fields.clearFields } : {}),
  orderId,
  quantity: 1,
})
