/** Trục mà kiện của loại được xoay quanh. */
export type RotationAxes = { readonly x: boolean; readonly y: boolean; readonly z: boolean }

/** Trường người dùng nhập của một loại kiện: cm, kg. */
export type PackageTypeFields = {
  /** Mã loại; để trống hay nguồn không có mã loại thì `null`. */
  readonly code: string | null
  readonly name: string
  readonly lengthCm: number
  readonly widthCm: number
  readonly heightCm: number
  readonly weightKg: number
  /** Khối lượng tối đa xếp lên trên; 0 là không xếp chồng. */
  readonly maxStackWeightKg: number
  /** Sức chịu nén mặt trên (kg/m²); `null` là chưa có số liệu. */
  readonly topLoadCapacityKgM2: number | null
  readonly fragile: boolean
  readonly rotationAllowed: boolean
  /** Nguồn không khai từng trục thì `null`. */
  readonly axes: RotationAxes | null
}

/** Một loại kiện của danh mục. */
export type PackageTypeItem = PackageTypeFields & { readonly id: string }

export type PackageTypeFilters = { readonly search: string }

/** Trường nguồn đang dùng có. */
export type PackageTypesCapabilities = {
  readonly codes: boolean
  readonly rotationAxes: boolean
  readonly topLoadCapacity: boolean
  /** Kích thước chỉ nhận số cm nguyên. */
  readonly wholeCentimetres: boolean
}
