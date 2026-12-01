/**
 * Hàm → endpoint backend; mỗi nguồn là một adapter (`company-warehouses-mock.ts`, `company-warehouses-http.ts`). Chỉ đọc.
 *   fetchCompanyWarehouses   GET   /api/company-warehouses
 *   fetchWarehouseStaff      GET   /api/company-warehouses/{id}/staff-assignments
 */
import { createAdapter } from '@/data/adapter'

import { httpCompanyWarehousesApi } from './company-warehouses-http'
import { mockCompanyWarehousesApi } from './company-warehouses-mock'
import type { CompanyWarehouse, CompanyWarehousesCapabilities, WarehouseStaff } from './company-warehouses-model'

/** Hợp đồng dữ liệu của màn Kho bãi: kho của công ty người đang đăng nhập. */
export type CompanyWarehousesApi = {
  readonly capabilities: CompanyWarehousesCapabilities
  /** Mọi kho, kể cả kho ngừng hoạt động; kho mặc định đứng đầu. */
  fetchCompanyWarehouses(): Promise<readonly CompanyWarehouse[]>
  /** Nhân viên đang được gán ở một kho, theo tên. */
  fetchWarehouseStaff(warehouseId: string): Promise<readonly WarehouseStaff[]>
}

const adapter = createAdapter<CompanyWarehousesApi>('companyWarehouses', {
  mock: () => mockCompanyWarehousesApi(),
  http: () => httpCompanyWarehousesApi(),
})

/** Việc màn Kho bãi làm được với nguồn đang dùng. */
export function companyWarehousesCapabilities(): CompanyWarehousesCapabilities {
  return adapter().capabilities
}

// GET /api/company-warehouses
export function fetchCompanyWarehouses(): Promise<readonly CompanyWarehouse[]> {
  return adapter().fetchCompanyWarehouses()
}

// GET /api/company-warehouses/{id}/staff-assignments
export function fetchWarehouseStaff(warehouseId: string): Promise<readonly WarehouseStaff[]> {
  return adapter().fetchWarehouseStaff(warehouseId)
}
