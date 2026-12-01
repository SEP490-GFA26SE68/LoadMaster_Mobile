import { useQuery } from '@tanstack/react-query'

import { fetchShippingCustomers, shippingCustomersCapabilities } from './customers-api'
import type { ShippingCustomersCapabilities } from './customers-model'

/** Đường dẫn của màn trên app (bản web là `/kho-khach-hang`). */
export const WAREHOUSE_CUSTOMERS = '/warehouse-customers'

const NO_CAPABILITIES: ShippingCustomersCapabilities = { customers: false }

/** Việc màn làm được với nguồn đang dùng; nguồn chưa nối (`HTTP_NOT_WIRED`) là không làm được gì. */
export function useShippingCustomersCapabilities(): ShippingCustomersCapabilities {
  try {
    return shippingCustomersCapabilities()
  } catch {
    return NO_CAPABILITIES
  }
}

export function useShippingCustomers() {
  return useQuery({ queryKey: ['warehouse-customers'], queryFn: fetchShippingCustomers, staleTime: 0 })
}
