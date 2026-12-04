import { failure, fail, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpCompanyWarehousesApi } from './company-warehouses-http'
import { mockCompanyWarehousesApi } from './company-warehouses-mock'

/* Nguồn máy chủ của màn Kho bãi trên máy chủ giả; kho mẫu không có danh mục kho. */

const WAREHOUSE = {
  id: 7,
  companyId: 2,
  warehouseName: ' Kho Long Bình ',
  address: ' 12 Đường số 3, KCN Long Bình, Biên Hoà ',
  latitude: '10.9320000',
  longitude: 106.89,
  isDefault: true,
  isActive: true,
  createdAt: '2026-11-01T02:00:00Z',
  updatedAt: '2026-11-01T02:00:00Z',
}

function warehouses(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpCompanyWarehousesApi(() => client) }
}

test('danh sách gồm cả kho ngừng hoạt động, giữ thứ tự của máy chủ', async () => {
  const rows = [WAREHOUSE, { ...WAREHOUSE, id: 9, warehouseName: 'Kho Amata', isDefault: false, isActive: false, latitude: null, longitude: null }]
  const { calls, api } = warehouses({ 'GET /api/company-warehouses': () => ok(rows) })
  expect(await api.fetchCompanyWarehouses()).toEqual([
    {
      id: '7',
      name: 'Kho Long Bình',
      address: '12 Đường số 3, KCN Long Bình, Biên Hoà',
      location: { lat: 10.932, lng: 106.89 },
      isDefault: true,
      isActive: true,
    },
    { id: '9', name: 'Kho Amata', address: '12 Đường số 3, KCN Long Bình, Biên Hoà', location: null, isDefault: false, isActive: false },
  ])
  expect(calls[0]?.query).toEqual({ activeOnly: 'false' })
})

test('toạ độ thiếu một số, hay ngoài vĩ độ kinh độ, là chưa có toạ độ', async () => {
  const rows = [{ ...WAREHOUSE, longitude: null }, { ...WAREHOUSE, id: 8, latitude: 106.89, longitude: 10.93 }]
  const { api } = warehouses({ 'GET /api/company-warehouses': () => ok(rows) })
  expect((await api.fetchCompanyWarehouses()).map((item) => item.location)).toEqual([null, null])
})

test('nhân viên của kho: chỉ người đang được gán, tài khoản bị khoá vẫn hiện', async () => {
  const rows = [
    { userId: 31, fullName: 'Lê Văn Kho', status: 'ACTIVE', active: true },
    { userId: 32, fullName: 'Phạm Thị Xếp', status: 'SUSPENDED', active: true },
    { userId: 33, fullName: 'Trần Đã Thu Hồi', status: 'ACTIVE', active: false },
  ]
  const { api } = warehouses({ 'GET /api/company-warehouses/7/staff-assignments': () => ok(rows) })
  expect(await api.fetchWarehouseStaff('7')).toEqual([
    { id: '31', name: 'Lê Văn Kho', accountActive: true },
    { id: '32', name: 'Phạm Thị Xếp', accountActive: false },
  ])
})

test('lỗi của máy chủ đi thẳng', async () => {
  const { api } = warehouses({ 'GET /api/company-warehouses': () => fail(403, 'UNAUTHORIZED') })
  expect(await failure(() => api.fetchCompanyWarehouses())).toMatchObject({ status: 403, code: 'UNAUTHORIZED' })
})

test('kho mẫu không có kho bãi', async () => {
  const api = mockCompanyWarehousesApi()
  expect(api.capabilities).toEqual({ warehouses: false })
  expect(await failure(() => api.fetchCompanyWarehouses())).toMatchObject({ code: 'NOT_SUPPORTED' })
})
