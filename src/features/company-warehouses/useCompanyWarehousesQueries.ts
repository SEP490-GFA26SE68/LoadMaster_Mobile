import { useQuery } from '@tanstack/react-query'

import { companyWarehousesCapabilities, fetchCompanyWarehouses, fetchWarehouseStaff } from './company-warehouses-api'
import type { CompanyWarehousesCapabilities } from './company-warehouses-model'

/** Gốc của mọi khoá Query của màn: kéo xuống làm mới cả danh sách lẫn phân công. */
export const COMPANY_WAREHOUSES_KEY = ['company-warehouses'] as const

const NO_CAPABILITIES: CompanyWarehousesCapabilities = { warehouses: false }

/** Việc màn làm được với nguồn đang dùng; nguồn chưa nối (`HTTP_NOT_WIRED`) là không làm được gì. */
export function useCompanyWarehousesCapabilities(): CompanyWarehousesCapabilities {
  try {
    return companyWarehousesCapabilities()
  } catch {
    return NO_CAPABILITIES
  }
}

export function useCompanyWarehouses() {
  return useQuery({ queryKey: [...COMPANY_WAREHOUSES_KEY, 'list'], queryFn: fetchCompanyWarehouses, staleTime: 0 })
}

/** Nhân viên của một kho: mỗi thẻ kho đọc phần của nó. */
export function useWarehouseStaff(warehouseId: string) {
  return useQuery({ queryKey: [...COMPANY_WAREHOUSES_KEY, 'staff', warehouseId], queryFn: () => fetchWarehouseStaff(warehouseId), staleTime: 0 })
}
