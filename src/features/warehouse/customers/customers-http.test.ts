import { failure, fail, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpShippingCustomersApi } from './customers-http'
import { mockShippingCustomersApi } from './customers-mock'

/* Nguồn máy chủ của màn Khách gửi hàng trên máy chủ giả; kho mẫu không có khách hàng. */

const REQUIREMENT = {
  id: 31,
  companyId: 2,
  customerId: 5,
  customerName: ' Điện máy Xanh ',
  destination: '12 Phạm Văn Thuận, Biên Hoà',
  deadline: '2026-12-04T17:00:00',
  priority: 'HIGH',
  expectedPackageCount: 4,
  receivedPackageCount: 2,
  packageIds: [7001, 7002],
  status: 'PENDING',
  droppedPackageCount: 0,
  shortDelivered: false,
  tripId: null,
  tripCode: null,
  createdAt: '2026-12-01T08:15:30.123456',
}

function customers(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpShippingCustomersApi(() => client) }
}

test('đọc mọi yêu cầu giao theo hạn rồi gom theo khách', async () => {
  const rows = [REQUIREMENT, { ...REQUIREMENT, id: 32, expectedPackageCount: null, receivedPackageCount: 1 }]
  const { calls, api } = customers({ 'GET /api/delivery-requirements': () => ok(rows) })
  expect(await api.fetchShippingCustomers()).toEqual([
    {
      id: '5',
      name: 'Điện máy Xanh',
      requirements: [
        { id: '31', destination: '12 Phạm Văn Thuận, Biên Hoà', status: 'PENDING', received: 2, expected: 4 },
        { id: '32', destination: '12 Phạm Văn Thuận, Biên Hoà', status: 'PENDING', received: 1, expected: null },
      ],
    },
  ])
  expect(calls[0]?.query).toMatchObject({ sortBy: 'deadline', sortDir: 'ASC', page: '0' })
})

test('đọc hết các trang của máy chủ', async () => {
  const rows = Array.from({ length: 130 }, (_, index) => ({ ...REQUIREMENT, id: index + 1 }))
  const { calls, api } = customers({
    'GET /api/delivery-requirements': ({ query }) => {
      const start = Number(query.page) * Number(query.size)
      return ok(rows.slice(start, start + Number(query.size)))
    },
  })
  const [customer] = await api.fetchShippingCustomers()
  expect(customer?.requirements).toHaveLength(130)
  expect(calls).toHaveLength(2)
})

test('máy chủ không trả số kiện đã nhận thì đếm kiện của yêu cầu; không có kiện nào là 0', async () => {
  const rows = [
    { ...REQUIREMENT, receivedPackageCount: undefined },
    { ...REQUIREMENT, id: 32, receivedPackageCount: null, packageIds: null },
  ]
  const { api } = customers({ 'GET /api/delivery-requirements': () => ok(rows) })
  const [customer] = await api.fetchShippingCustomers()
  expect(customer?.requirements.map((item) => item.received)).toEqual([2, 0])
})

test('yêu cầu còn trong chuyến mà kho đã bỏ kiện là giao thiếu, như màn Yêu cầu giao', async () => {
  const rows = [{ ...REQUIREMENT, status: 'IN_TRIP', shortDelivered: true, tripId: 41, tripCode: 'TRIP-0041' }]
  const { api } = customers({ 'GET /api/delivery-requirements': () => ok(rows) })
  const [customer] = await api.fetchShippingCustomers()
  expect(customer?.requirements[0]?.status).toBe('PARTIAL')
})

test('trạng thái lạ là lỗi của máy chủ; lỗi quyền đi thẳng ra màn', async () => {
  const strange = customers({ 'GET /api/delivery-requirements': () => ok([{ ...REQUIREMENT, status: 'SHIPPED' }]) })
  expect((await failure(() => strange.api.fetchShippingCustomers())).code).toBe('SERVER_ERROR')
  const denied = customers({ 'GET /api/delivery-requirements': () => fail(403, 'FORBIDDEN') })
  expect((await failure(() => denied.api.fetchShippingCustomers())).code).toBe('FORBIDDEN')
})

test('kho mẫu không có khách gửi hàng', async () => {
  const api = mockShippingCustomersApi()
  expect(api.capabilities.customers).toBe(false)
  expect((await failure(() => api.fetchShippingCustomers())).code).toBe('NOT_SUPPORTED')
})
