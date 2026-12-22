import { fail, failure, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpPackageTypesApi } from './package-types-http'
import type { PackageTypeFields } from './package-types-model'

/* Danh mục loại kiện trên máy chủ giả. */

const TYPE = {
  id: 5,
  companyId: 1,
  typeCode: 'BOX-L',
  name: 'Thùng lớn',
  length: 60,
  width: 40,
  height: 50,
  weightKg: '18.50',
  maxStackingWeightKg: '40.00',
  topLoadCapacityKgM2: '300.00',
  minSupportRatio: '0.800',
  isFragile: false,
  rotationAllowed: true,
  allowRotateX: false,
  allowRotateY: false,
  allowRotateZ: true,
}

const ITEM = {
  id: '5',
  code: 'BOX-L',
  name: 'Thùng lớn',
  lengthCm: 60,
  widthCm: 40,
  heightCm: 50,
  weightKg: 18.5,
  maxStackWeightKg: 40,
  fragile: false,
  rotationAllowed: true,
  axes: { x: false, y: false, z: true },
}

const FIELDS: PackageTypeFields = {
  code: 'BOX-L',
  name: 'Thùng lớn',
  lengthCm: 60,
  widthCm: 40,
  heightCm: 50,
  weightKg: 18.5,
  maxStackWeightKg: 40,
  fragile: false,
  rotationAllowed: true,
  axes: { x: false, y: false, z: true },
}

const BODY = {
  typeCode: 'BOX-L',
  name: 'Thùng lớn',
  length: 60,
  width: 40,
  height: 50,
  weightKg: 18.5,
  maxStackingWeightKg: 40,
  isFragile: false,
  rotationAllowed: true,
  allowRotateX: false,
  allowRotateY: false,
  allowRotateZ: true,
}

function types(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpPackageTypesApi({ client: () => client }) }
}

test('máy chủ có mã loại, trục xoay và chỉ nhận số cm nguyên', () => {
  expect(types({}).api.capabilities).toEqual({ codes: true, rotationAxes: true, wholeCentimetres: true })
})

test('danh sách: từ khoá gửi máy chủ, sắp theo tên, đọc từng trang', async () => {
  const { calls, api } = types({ 'GET /api/package-types': () => ok(Array.from({ length: 20 }, (_, index) => ({ ...TYPE, id: index + 1 }))) })
  const page = await api.fetchTypes({ search: ' thùng ' }, 1)
  expect(page.nextPage).toBe(2)
  expect(page.items[4]).toEqual(ITEM)
  expect(calls[0]?.query).toEqual({ search: 'thùng', sortBy: 'name', sortDir: 'ASC', page: '1', size: '20' })

  await api.fetchTypes({ search: '  ' }, 0)
  expect(calls[1]?.query).toEqual({ sortBy: 'name', sortDir: 'ASC', page: '0', size: '20' })
})

test('máy chủ không trả thì là chưa có: mã loại, tải trên (không giới hạn); cờ vắng lấy mặc định của máy chủ', async () => {
  const bare = { id: 6, name: 'Pallet', length: 120, width: 100, height: 100, weightKg: 450 }
  const { api } = types({ 'GET /api/package-types/6': () => ok(bare) })
  expect(await api.fetchType('6')).toEqual({
    id: '6',
    code: null,
    name: 'Pallet',
    lengthCm: 120,
    widthCm: 100,
    heightCm: 100,
    weightKg: 450,
    maxStackWeightKg: null,
    fragile: false,
    rotationAllowed: true,
    axes: { x: true, y: true, z: true },
  })
})

test('tải trên 0 của máy chủ vẫn là 0, null vẫn là null', async () => {
  const { api } = types({
    'GET /api/package-types/5': () => ok({ ...TYPE, maxStackingWeightKg: '0.00' }),
    'GET /api/package-types/6': () => ok({ ...TYPE, maxStackingWeightKg: null }),
  })
  expect((await api.fetchType('5')).maxStackWeightKg).toBe(0)
  expect((await api.fetchType('6')).maxStackWeightKg).toBeNull()
})

test('loại kiện không có là NOT_FOUND', async () => {
  const { api } = types({ 'GET /api/package-types/9': () => fail(404) })
  expect((await failure(() => api.fetchType('9'))).code).toBe('NOT_FOUND')
})

test('thêm gửi đủ trường, không gửi sức chịu nén; ô để trống gửi null', async () => {
  const { calls, api } = types({ 'POST /api/package-types': () => ok(TYPE) })
  expect(await api.createType(FIELDS)).toEqual(ITEM)
  expect(calls[0]?.body).toEqual(BODY)

  await api.createType({ ...FIELDS, code: null, maxStackWeightKg: null })
  expect(calls[1]?.body).toEqual({ ...BODY, typeCode: null, maxStackingWeightKg: null })
})

test('sửa gửi đúng loại đó, giữ mã loại và từng trục xoay', async () => {
  const { calls, api } = types({ 'PUT /api/package-types/5': () => ok({ ...TYPE, name: 'Thùng lớn 2' }) })
  expect((await api.updateType('5', { ...FIELDS, name: 'Thùng lớn 2' })).name).toBe('Thùng lớn 2')
  expect(calls[0]?.body).toEqual({ ...BODY, name: 'Thùng lớn 2' })
})

test('bỏ trống tải trên đã lưu thì gửi trường cần xoá', async () => {
  const { calls, api } = types({ 'PUT /api/package-types/5': () => ok({ ...TYPE, maxStackingWeightKg: null }) })
  const saved = await api.updateType('5', { ...FIELDS, maxStackWeightKg: null, clearFields: ['maxStackingWeightKg'] })
  expect(saved.maxStackWeightKg).toBeNull()
  expect(calls[0]?.body).toEqual({ ...BODY, maxStackingWeightKg: null, clearFields: ['maxStackingWeightKg'] })
})

test('mã loại đã có giữ mã lỗi của máy chủ', async () => {
  const { api } = types({ 'POST /api/package-types': () => fail(409, 'PACKAGE_TYPE_CODE_ALREADY_EXISTS') })
  expect((await failure(() => api.createType(FIELDS))).code).toBe('PACKAGE_TYPE_CODE_ALREADY_EXISTS')
})

test('xoá; loại còn kiện dùng thì máy chủ trả 409 không kèm mã', async () => {
  const { calls, api } = types({ 'DELETE /api/package-types/5': () => ok(null), 'DELETE /api/package-types/6': () => fail(409) })
  await api.deleteType('5')
  expect(calls[0]).toMatchObject({ method: 'DELETE', path: '/api/package-types/5' })
  expect((await failure(() => api.deleteType('6'))).code).toBe('PACKAGE_TYPE_STILL_USED')
  expect((await failure(() => api.deleteType('7'))).code).toBe('NOT_FOUND')
})
