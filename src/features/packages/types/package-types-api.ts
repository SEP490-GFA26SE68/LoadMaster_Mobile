/**
 * Hàm → endpoint backend của danh mục loại kiện; mỗi nguồn là một adapter (`package-types-mock.ts` kho mẫu, `package-types-http.ts`
 * backend).
 *   fetchTypes   GET    /api/package-types
 *   fetchType    GET    /api/package-types/{id}
 *   createType   POST   /api/package-types
 *   updateType   PUT    /api/package-types/{id}
 *   deleteType   DELETE /api/package-types/{id}
 */
import { createAdapter } from '@/data/adapter'
import type { ListPage } from '@/lib/paged'

import { httpPackageTypesApi } from './package-types-http'
import { mockPackageTypesApi } from './package-types-mock'
import type { PackageTypeChange, PackageTypeFilters, PackageTypeItem, PackageTypesCapabilities } from './package-types-model'

/** Hợp đồng dữ liệu của màn Loại kiện: danh mục của công ty người đang đăng nhập, theo tên. */
export type PackageTypesApi = {
  readonly capabilities: PackageTypesCapabilities
  fetchTypes(filters: PackageTypeFilters, page: number): Promise<ListPage<PackageTypeItem>>
  fetchType(typeId: string): Promise<PackageTypeItem>
  createType(fields: PackageTypeChange): Promise<PackageTypeItem>
  /** `maxStackWeightKg: null` mà không nêu ở `clearFields` thì máy chủ giữ số đang lưu. */
  updateType(typeId: string, fields: PackageTypeChange): Promise<PackageTypeItem>
  deleteType(typeId: string): Promise<void>
}

const adapter = createAdapter<PackageTypesApi>('packages', { mock: () => mockPackageTypesApi(), http: () => httpPackageTypesApi() })

/** Trường màn Loại kiện có với nguồn đang dùng. */
export function packageTypesCapabilities(): PackageTypesCapabilities {
  return adapter().capabilities
}

// GET /api/package-types
export function fetchTypes(filters: PackageTypeFilters, page: number): Promise<ListPage<PackageTypeItem>> {
  return adapter().fetchTypes(filters, page)
}

// GET /api/package-types/{id}
export function fetchType(typeId: string): Promise<PackageTypeItem> {
  return adapter().fetchType(typeId)
}

// POST /api/package-types
export function createType(fields: PackageTypeChange): Promise<PackageTypeItem> {
  return adapter().createType(fields)
}

// PUT /api/package-types/{id}
export function updateType(typeId: string, fields: PackageTypeChange): Promise<PackageTypeItem> {
  return adapter().updateType(typeId, fields)
}

// DELETE /api/package-types/{id}
export function deleteType(typeId: string): Promise<void> {
  return adapter().deleteType(typeId)
}
