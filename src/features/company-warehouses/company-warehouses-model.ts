export type WarehouseLocation = { readonly lat: number; readonly lng: number }

/** Một kho của công ty. */
export type CompanyWarehouse = {
  readonly id: string
  readonly name: string
  readonly address: string
  /** `null`: kho chưa có toạ độ. */
  readonly location: WarehouseLocation | null
  readonly isDefault: boolean
  /** Kho ngừng hoạt động vẫn ở danh sách. */
  readonly isActive: boolean
}

/** Một nhân viên kho đang được gán ở một kho. */
export type WarehouseStaff = {
  readonly id: string
  readonly name: string
  /** `false`: tài khoản bị khoá hay chưa kích hoạt. */
  readonly accountActive: boolean
}

/** Việc màn Kho bãi làm được với nguồn đang dùng. */
export type CompanyWarehousesCapabilities = {
  /** Nguồn có danh mục kho của công ty. Không có thì app không có ô lối tắt và route của màn. */
  readonly warehouses: boolean
}
