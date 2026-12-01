import { notSupported } from '@/lib/office-backend'

import type { ShippingCustomersApi } from './customers-api'

/** Yêu cầu giao của kho mẫu không ghi khách hàng: màn không có ở nguồn này. */
export function mockShippingCustomersApi(): ShippingCustomersApi {
  return { capabilities: { customers: false }, fetchShippingCustomers: notSupported }
}
