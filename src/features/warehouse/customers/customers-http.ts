import { api, type ApiClient } from '@/data/http'
import { readAllPages } from '@/lib/office-backend'

import type { ShippingCustomersApi } from './customers-api'
import { customerRowOf, type ShippingRequirementDto } from './customers-http-dto'
import { groupByCustomer } from './customers-model'

/** Nguồn máy chủ của màn Khách gửi hàng: máy chủ không có danh sách khách cho kho, khách lấy từ yêu cầu giao (hạn gần nhất trước). */
export function httpShippingCustomersApi(client: () => ApiClient = api): ShippingCustomersApi {
  return {
    capabilities: { customers: true },

    async fetchShippingCustomers() {
      const rows = await readAllPages<ShippingRequirementDto>(client(), '/api/delivery-requirements', { sortBy: 'deadline', sortDir: 'ASC' })
      return groupByCustomer(rows.map(customerRowOf))
    },
  }
}
