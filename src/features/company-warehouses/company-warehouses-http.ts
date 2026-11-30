import { api, type ApiClient } from '@/data/http'

import type { CompanyWarehousesApi } from './company-warehouses-api'
import { companyWarehouseOf, warehouseStaffOf, type CompanyWarehouseDto, type WarehouseStaffDto } from './company-warehouses-http-dto'

/*
 * Nguồn máy chủ của màn Kho bãi (vai trò quản lý công ty). Máy chủ sắp sẵn: kho mặc định trước rồi theo tên kho; nhân viên theo tên.
 * `GET /staff` (mọi nhân viên kho của công ty) chỉ để chọn người khi gán, màn chỉ xem nên không đọc.
 */

const WAREHOUSES = '/api/company-warehouses'

export function httpCompanyWarehousesApi(client: () => ApiClient = api): CompanyWarehousesApi {
  return {
    capabilities: { warehouses: true },

    async fetchCompanyWarehouses() {
      const rows = await client().get<CompanyWarehouseDto[] | null>(WAREHOUSES, { query: { activeOnly: false } })
      return (rows ?? []).map(companyWarehouseOf)
    },

    async fetchWarehouseStaff(warehouseId) {
      const rows = await client().get<WarehouseStaffDto[] | null>(`${WAREHOUSES}/${encodeURIComponent(warehouseId)}/staff-assignments`)
      return (rows ?? []).filter((row) => row.active).map(warehouseStaffOf)
    },
  }
}
