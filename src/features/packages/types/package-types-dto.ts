import { roundCm, roundKg } from '@/domain/geometry'
import { decimalOf } from '@/lib/office-backend'

import { textOf } from '../packages-http-dto'

import type { PackageTypeFields, PackageTypeItem } from './package-types-model'

/* `PackageTypeRequest` / `PackageTypeResponse` của backend. Chỉ `package-types-http.ts` import file này. */

export type PackageTypeDto = {
  readonly id: number
  readonly typeCode?: string | null
  readonly name?: string | null
  readonly length?: number | null
  readonly width?: number | null
  readonly height?: number | null
  readonly weightKg?: number | string | null
  readonly maxStackingWeightKg?: number | string | null
  readonly topLoadCapacityKgM2?: number | string | null
  readonly isFragile?: boolean | null
  readonly rotationAllowed?: boolean | null
  readonly allowRotateX?: boolean | null
  readonly allowRotateY?: boolean | null
  readonly allowRotateZ?: boolean | null
}

/** Cờ xoay vắng là được xoay, như mặc định của máy chủ. */
export const packageTypeOf = (dto: PackageTypeDto): PackageTypeItem => ({
  id: String(dto.id),
  code: textOf(dto.typeCode),
  name: textOf(dto.name) ?? String(dto.id),
  lengthCm: roundCm(dto.length ?? 0),
  widthCm: roundCm(dto.width ?? 0),
  heightCm: roundCm(dto.height ?? 0),
  weightKg: roundKg(decimalOf(dto.weightKg) ?? 0),
  maxStackWeightKg: roundKg(decimalOf(dto.maxStackingWeightKg) ?? 0),
  topLoadCapacityKgM2: decimalOf(dto.topLoadCapacityKgM2) ?? null,
  fragile: dto.isFragile ?? false,
  rotationAllowed: dto.rotationAllowed ?? true,
  axes: { x: dto.allowRotateX ?? true, y: dto.allowRotateY ?? true, z: dto.allowRotateZ ?? true },
})

/** Lúc sửa máy chủ ghi đè mọi trường (mã loại `null` là bỏ mã), trừ sức chịu nén `null` là giữ số đang lưu. */
export const packageTypeRequest = (fields: PackageTypeFields) => ({
  typeCode: fields.code,
  name: fields.name.trim(),
  length: fields.lengthCm,
  width: fields.widthCm,
  height: fields.heightCm,
  weightKg: fields.weightKg,
  maxStackingWeightKg: fields.maxStackWeightKg,
  topLoadCapacityKgM2: fields.topLoadCapacityKgM2,
  isFragile: fields.fragile,
  rotationAllowed: fields.rotationAllowed,
  allowRotateX: fields.axes?.x ?? true,
  allowRotateY: fields.axes?.y ?? true,
  allowRotateZ: fields.axes?.z ?? true,
})
