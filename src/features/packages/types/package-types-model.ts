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
  /** Tải trên tối đa: `null` là không giới hạn, 0 là không đặt gì lên trên. */
  readonly maxStackWeightKg: number | null
  readonly fragile: boolean
  readonly rotationAllowed: boolean
  /** Nguồn không khai từng trục thì `null`. */
  readonly axes: RotationAxes | null
}

/**
 * Trường gửi đi khi thêm, sửa. Lúc sửa máy chủ giữ số đang lưu của trường `null`, nên số vừa bị bỏ trống phải nêu ở `clearFields`.
 */
export type PackageTypeChange = PackageTypeFields & { readonly clearFields?: readonly 'maxStackingWeightKg'[] }

/** Một loại kiện của danh mục. */
export type PackageTypeItem = PackageTypeFields & { readonly id: string }

export type PackageTypeFilters = { readonly search: string }

/** Trường nguồn đang dùng có. */
export type PackageTypesCapabilities = {
  readonly codes: boolean
  readonly rotationAxes: boolean
  /** Kích thước chỉ nhận số cm nguyên. */
  readonly wholeCentimetres: boolean
}
