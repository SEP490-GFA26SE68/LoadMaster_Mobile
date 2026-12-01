/**
 * Hàm → endpoint backend; mỗi nguồn là một adapter (`customers-mock.ts`, `customers-http.ts`). Chỉ đọc.
 *   fetchShippingCustomers   GET   /api/delivery-requirements
 */
import { createAdapter } from '@/data/adapter'

import { httpShippingCustomersApi } from './customers-http'
import { mockShippingCustomersApi } from './customers-mock'
import type { ShippingCustomer, ShippingCustomersCapabilities } from './customers-model'

/** Hợp đồng dữ liệu của màn Khách gửi hàng: yêu cầu giao của công ty, gom theo khách. */
export type ShippingCustomersApi = {
  readonly capabilities: ShippingCustomersCapabilities
  fetchShippingCustomers(): Promise<readonly ShippingCustomer[]>
}

const adapter = createAdapter<ShippingCustomersApi>('warehouse', {
  mock: () => mockShippingCustomersApi(),
  http: () => httpShippingCustomersApi(),
})

/** Việc màn Khách gửi hàng làm được với nguồn đang dùng. */
export function shippingCustomersCapabilities(): ShippingCustomersCapabilities {
  return adapter().capabilities
}

// GET /api/delivery-requirements
export function fetchShippingCustomers(): Promise<readonly ShippingCustomer[]> {
  return adapter().fetchShippingCustomers()
}
