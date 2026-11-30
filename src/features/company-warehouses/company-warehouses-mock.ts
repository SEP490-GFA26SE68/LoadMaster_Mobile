import { notSupported } from '@/lib/office-backend'

import type { CompanyWarehousesApi } from './company-warehouses-api'

/** Kho mẫu không có danh mục kho của công ty (chỉ có kho xuất phát của công ty): màn không có ở nguồn này. */
export function mockCompanyWarehousesApi(): CompanyWarehousesApi {
  return {
    capabilities: { warehouses: false },
    fetchCompanyWarehouses: notSupported,
    fetchWarehouseStaff: notSupported,
  }
}
