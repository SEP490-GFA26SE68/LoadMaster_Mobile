import { failure, fail, fakeDriverBackend, file, ok, type Routes } from '@/test/driver-backend'

import { httpPackagesApi } from './packages-http'
import type { NewPackages, PackageFields } from './packages-model'

/* Thêm, sửa kiện và tải nhãn của Kho kiện trên máy chủ giả. */

const PACKAGE = {
  id: 7001,
  orderId: 12,
  packageTypeId: 5,
  packageTypeName: 'Thùng lớn',
  packageCode: 'DMX-01',
  packageName: 'Tủ lạnh 180L',
  actualLength: 60,
  actualWidth: 55,
  actualHeight: 120,
  actualWeightKg: 62.5,
  handlingClass: 'FRAGILE',
  destination: 'KCN Amata, Biên Hoà',
  status: 'PENDING',
  note: 'Để đứng',
  uprightOnly: true,
  stackable: null,
  mustLoad: true,
  maxTopLoadKg: '40.50',
}

const FIELDS: PackageFields = {
  packageCode: 'DMX-01',
  name: 'Tủ lạnh 180L',
  typeId: '5',
  size: null,
  weightKg: 62.5,
  handlingClass: 'FRAGILE',
  destination: 'KCN Amata, Biên Hoà',
  note: 'Để đứng',
  rules: { uprightOnly: true, stackable: false, mustLoad: true, maxTopLoadKg: 40.5 },
}

const NEW: NewPackages = { ...FIELDS, quantity: 3, requirementId: '31' }

function packages(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpPackagesApi({ requirementLinks: true, client: () => client }) }
}

test('chi tiết kèm loại kiện và luật xếp đang lưu', async () => {
  const { api } = packages({ 'GET /api/packages/7001': () => ok(PACKAGE) })
  expect(await api.fetchPackage('7001')).toMatchObject({
    typeId: '5',
    rules: { uprightOnly: true, stackable: null, mustLoad: true, maxTopLoadKg: 40.5 },
  })
})

test('loại kiện để chọn đọc đủ mọi trang, kích thước cm', async () => {
  const type = (id: number) => ({ id, name: `Thùng ${id}`, typeCode: null, length: 60, width: 40, height: 40, weightKg: '18.00' })
  const pages = [Array.from({ length: 100 }, (_, index) => type(index + 1)), [type(101)]]
  const { calls, api } = packages({ 'GET /api/package-types': ({ query }) => ok(pages[Number(query.page)]) })
  const types = await api.fetchTypeOptions()
  expect(types).toHaveLength(101)
  expect(types[0]).toEqual({ id: '1', name: 'Thùng 1', lengthCm: 60, widthCm: 40, heightCm: 40, weightKg: 18 })
  expect(calls.map((call) => call.query.page)).toEqual(['0', '1'])
})

test('chỉ yêu cầu giao còn chờ và chưa vào chuyến nhận được kiện mới', async () => {
  const row = {
    customerName: ' Điện máy Xanh ',
    destination: 'Biên Hoà',
    deadline: '2026-12-05T17:00:00',
    status: 'PENDING',
    expectedPackageCount: 10,
    receivedPackageCount: 4,
    tripId: null,
  }
  const { calls, api } = packages({
    'GET /api/delivery-requirements': () =>
      ok([
        { ...row, id: 31 },
        { ...row, id: 32, tripId: 9 },
        { ...row, id: 33, status: 'ASSIGNED' },
        { ...row, id: 34, customerName: null, deadline: null, expectedPackageCount: null, receivedPackageCount: null },
      ]),
  })
  expect(await api.fetchPendingRequirements()).toEqual([
    { id: '31', customerName: 'Điện máy Xanh', destination: 'Biên Hoà', deadline: '2026-12-05T10:00:00.000Z', expectedCount: 10, receivedCount: 4 },
    { id: '34', customerName: null, destination: 'Biên Hoà', deadline: null, expectedCount: null, receivedCount: 0 },
  ])
  expect(calls[0]?.query).toMatchObject({ status: 'PENDING' })
})

describe('thêm kiện', () => {
  test('gửi một lượt theo yêu cầu giao, trả các kiện vừa tạo', async () => {
    const { calls, api } = packages({
      'POST /api/packages/batch': () =>
        ok([
          { ...PACKAGE, id: 7001, packageCode: 'DMX-01-001' },
          { ...PACKAGE, id: 7002, packageCode: 'DMX-01-002' },
        ]),
    })
    const created = await api.createPackages(NEW)
    expect(created.map(({ id, packageCode }) => ({ id, packageCode }))).toEqual([
      { id: '7001', packageCode: 'DMX-01-001' },
      { id: '7002', packageCode: 'DMX-01-002' },
    ])
    expect(calls[0]?.body).toEqual({
      deliveryRequirementId: 31,
      orderId: null,
      packageTypeId: 5,
      packageCode: 'DMX-01',
      packageName: 'Tủ lạnh 180L',
      quantity: 3,
      actualLength: null,
      actualWidth: null,
      actualHeight: null,
      actualWeightKg: 62.5,
      handlingClass: 'FRAGILE',
      destination: 'KCN Amata, Biên Hoà',
      note: 'Để đứng',
      uprightOnly: true,
      stackable: false,
      mustLoad: true,
      maxTopLoadKg: 40.5,
    })
  })

  test('không có loại kiện thì gửi kích thước đã nhập; ô để trống gửi chuỗi rỗng', async () => {
    const { calls, api } = packages({ 'POST /api/packages/batch': () => ok([PACKAGE]) })
    await api.createPackages({ ...NEW, typeId: null, size: { lengthCm: 60.5, widthCm: 40, heightCm: 30 }, name: null, note: null, rules: null })
    expect(calls[0]?.body).toMatchObject({ packageTypeId: null, actualLength: 60.5, actualWidth: 40, actualHeight: 30, packageName: '', note: '' })
    expect(calls[0]?.body).not.toHaveProperty('uprightOnly')
  })

  test('yêu cầu giao đã vào chuyến: giữ mã của máy chủ', async () => {
    const { api } = packages({ 'POST /api/packages/batch': () => fail(409, 'INVALID_DELIVERY_REQUIREMENT_TRANSITION') })
    expect(await failure(() => api.createPackages(NEW))).toMatchObject({ code: 'INVALID_DELIVERY_REQUIREMENT_TRANSITION' })
  })
})

describe('sửa kiện', () => {
  test('đọc kiện trước để gửi lại đơn hàng đang giữ nó, không đụng yêu cầu giao', async () => {
    const { calls, api } = packages({
      'GET /api/packages/7001': () => ok(PACKAGE),
      'PUT /api/packages/7001': () => ok({ ...PACKAGE, packageCode: 'DMX-09' }),
    })
    const updated = await api.updatePackage('7001', { ...FIELDS, packageCode: 'DMX-09' })
    expect(updated).toMatchObject({ id: '7001', packageCode: 'DMX-09' })
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual(['GET /api/packages/7001', 'PUT /api/packages/7001'])
    expect(calls[1]?.body).toMatchObject({ orderId: 12, packageCode: 'DMX-09', quantity: 1, packageTypeId: 5 })
    expect(calls[1]?.body).not.toHaveProperty('deliveryRequirementId')
  })

  test('kiện vừa được xếp lên xe thì không sửa', async () => {
    const { calls, api } = packages({ 'GET /api/packages/7001': () => ok({ ...PACKAGE, status: 'LOADED' }) })
    expect(await failure(() => api.updatePackage('7001', FIELDS))).toMatchObject({ code: 'PACKAGE_NOT_EDITABLE' })
    expect(calls).toHaveLength(1)
  })

  test('máy chủ từ chối không kèm mã là không sửa được; kiện đã mất là không tìm thấy', async () => {
    const { api } = packages({ 'GET /api/packages/7001': () => ok(PACKAGE), 'PUT /api/packages/7001': () => fail(400) })
    expect(await failure(() => api.updatePackage('7001', FIELDS))).toMatchObject({ code: 'PACKAGE_NOT_EDITABLE' })
    expect(await failure(() => api.updatePackage('1', FIELDS))).toMatchObject({ code: 'NOT_FOUND' })
  })
})

describe('nhãn', () => {
  test('tải một tệp PDF cho các kiện đã chọn', async () => {
    const { calls, api } = packages({ 'POST /api/packages/export/labels': () => file([37, 80, 68, 70]) })
    expect([...(await api.fetchLabels(['7001', '7002']))]).toEqual([37, 80, 68, 70])
    expect(calls[0]?.body).toEqual({ packageIds: [7001, 7002] })
  })

  test('nhãn của cả chuyến; chuyến chưa có kiện giữ mã của máy chủ', async () => {
    const { api } = packages({
      'GET /api/packages/export/labels/trip/41': () => file([37]),
      'GET /api/packages/export/labels/trip/42': () => fail(409, 'TRIP_HAS_NO_PACKAGES'),
    })
    expect([...(await api.fetchTripLabels('41'))]).toEqual([37])
    expect(await failure(() => api.fetchTripLabels('42'))).toMatchObject({ code: 'TRIP_HAS_NO_PACKAGES' })
  })
})

test.each([null, false, true])('update HTTP preserves stackable %s and sends clear only on explicit request', async value => {
  const { calls, api } = packages({ 'GET /api/packages/7001': () => ok(PACKAGE),
    'PUT /api/packages/7001': () => ok({ ...PACKAGE, stackable: value }) })
  await api.updatePackage('7001', { ...FIELDS,
    ...(value === null ? { clearFields: ['stackable'] as const } : {}),
    rules: { uprightOnly: true, stackable: value, mustLoad: true, maxTopLoadKg: 0 } })
  expect(calls.map(call => call.method)).toEqual(['GET', 'PUT'])
  expect(calls[1]?.body).toMatchObject({ stackable: value, maxTopLoadKg: 0, orderId: 12 })
  if (value === null) expect(calls[1]?.body).toHaveProperty('clearFields', ['stackable'])
  else expect(calls[1]?.body).not.toHaveProperty('clearFields')
})
