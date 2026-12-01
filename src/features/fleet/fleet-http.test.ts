import { failure, fail, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpFleetApi } from './fleet-http'

/* Nguồn máy chủ của màn Đội xe trên máy chủ giả: tham số tìm, lọc; loại xe ghép theo mã; số máy chủ không khai thì không có. */

const VEHICLE = {
  id: 12,
  name: 'Isuzu NQR 550 ',
  licensePlate: '51C-284.19',
  vehicleTypeId: 3,
  vehicleTypeName: 'Xe tải 5,5 tấn',
  companyId: 2,
  status: 'IN_TRIP',
  maintenanceNote: null,
  maintenanceSince: null,
  currentTripId: 41,
  currentTripCode: 'TRIP-0041',
  currentTripStatus: 'LOADING',
}

const TYPE = { id: 3, name: ' Xe tải 5,5 tấn ', innerLength: 570, innerWidth: 210, innerHeight: 215, maxPayloadKg: '5500.00' }

const CONFIG = {
  vehicleId: 12,
  vehicleName: 'Isuzu NQR 550',
  licensePlate: '51C-284.19',
  vehicleTypeId: 3,
  vehicleTypeName: 'Xe tải 5,5 tấn',
  innerLength: 570,
  innerWidth: 210,
  innerHeight: 215,
  doorWidth: 200,
  doorHeight: 205,
  maxPayloadKg: '5500.00',
  frontAxleLimitKg: 3600,
  rearAxleLimitKg: '6600.00',
  maxCogOffsetRatio: 0.15,
  frontAxleX: -100,
  rearAxleX: 377.5,
  emptyFrontAxleLoadKg: 2300,
  emptyRearAxleLoadKg: 1700,
  obstacles: [
    { id: 1, name: 'Hốc trái', type: 'WHEEL_ARCH', x: 330, y: 0, z: 0, length: 95, width: 25, height: 30, loadBearing: false },
    { id: 2, name: 'Hốc phải', type: 'WHEEL_ARCH', x: 330, y: 185, z: 0, length: 95, width: 25, height: 30, loadBearing: false },
    { id: 3, name: 'Lạ', type: 'SPARE_WHEEL', x: 0, y: 0, z: 0, length: 10, width: 10, height: 10, loadBearing: false },
  ],
  bodyStyle: 'TRUCK_BOX',
}

function fleet(routes: Routes) {
  const { calls, client } = fakeDriverBackend({ 'GET /api/vehicle-types': () => ok([TYPE]), ...routes })
  return { calls, api: httpFleetApi({ tripLinks: true, client: () => client }) }
}

const ALL = { search: '', status: null, typeId: null }

describe('httpFleetApi', () => {
  test('danh sách: sắp theo tên, tải trọng ghép từ loại xe, xe đang chạy kèm mã chuyến', async () => {
    const { calls, api } = fleet({ 'GET /api/vehicles': () => ok([VEHICLE]) })
    const page = await api.fetchVehicles(ALL, 0)
    expect(calls.find((call) => call.path === '/api/vehicles')?.query).toEqual({ sortBy: 'name', sortDir: 'ASC', page: '0', size: '20' })
    expect(page).toEqual({
      items: [
        {
          id: '12',
          name: 'Isuzu NQR 550 · 51C-284.19',
          status: 'in_use',
          typeName: 'Xe tải 5,5 tấn',
          payloadKg: 5500,
          tripId: 'TRIP-0041',
          maintenance: null,
        },
      ],
      nextPage: null,
    })
  })

  test('gửi từ khoá, trạng thái của máy chủ và loại xe', async () => {
    const { calls, api } = fleet({ 'GET /api/vehicles': () => ok([]) })
    await api.fetchVehicles({ search: ' nqr ', status: 'in_use', typeId: '3' }, 1)
    expect(calls.find((call) => call.path === '/api/vehicles')?.query).toEqual({
      search: 'nqr',
      status: 'IN_TRIP',
      vehicleTypeId: '3',
      sortBy: 'name',
      sortDir: 'ASC',
      page: '1',
      size: '20',
    })
  })

  test('bảo dưỡng: ghi chú và mốc giờ Việt Nam; mã chuyến cũ không hiện ở xe không chạy', async () => {
    const rows = [
      { ...VEHICLE, id: 1, status: 'MAINTENANCE', maintenanceNote: ' Thay má phanh ', maintenanceSince: '2026-11-26T09:15:00' },
      { ...VEHICLE, id: 2, status: 'RETIRED', vehicleTypeId: 99, vehicleTypeName: null },
      { ...VEHICLE, id: 3, status: 'AVAILABLE', licensePlate: '  ' },
    ]
    const { api } = fleet({ 'GET /api/vehicles': () => ok(rows) })
    const { items } = await api.fetchVehicles(ALL, 0)
    expect(items).toMatchObject([
      { status: 'maintenance', tripId: null, maintenance: { note: 'Thay má phanh', since: '2026-11-26T02:15:00.000Z' } },
      { status: 'retired', tripId: null, maintenance: null, typeName: null, payloadKg: null },
      { status: 'available', tripId: null, name: 'Isuzu NQR 550' },
    ])
  })

  test('loại xe để lọc: theo tên, mã là chuỗi', async () => {
    const { api } = fleet({ 'GET /api/vehicle-types': () => ok([TYPE, { ...TYPE, id: 4, name: 'Van 500 kg' }, { ...TYPE, id: 5, name: 'Đầu kéo' }]) })
    expect(await api.fetchVehicleTypes()).toEqual([
      { id: '5', name: 'Đầu kéo' },
      { id: '4', name: 'Van 500 kg' },
      { id: '3', name: 'Xe tải 5,5 tấn' },
    ])
  })

  test('chi tiết: thông số theo cấu hình xe, vật cản đếm theo loại, loại lạ là vật cản khác', async () => {
    const { api } = fleet({ 'GET /api/vehicles/12': () => ok(VEHICLE), 'GET /api/vehicles/12/config': () => ok(CONFIG) })
    expect(await api.fetchVehicle('12')).toEqual({
      id: '12',
      name: 'Isuzu NQR 550 · 51C-284.19',
      status: 'in_use',
      typeName: 'Xe tải 5,5 tấn',
      payloadKg: 5500,
      tripId: 'TRIP-0041',
      maintenance: null,
      facts: {
        lengthCm: 570,
        widthCm: 210,
        heightCm: 215,
        door: { widthCm: 200, heightCm: 205 },
        clearanceCm: null,
        axleCount: 2,
        frontLimitKg: 3600,
        rearLimitKg: 6600,
        obstacles: [
          { type: 'WHEEL_ARCH', count: 2 },
          { type: 'OTHER', count: 1 },
        ],
        bodyStyle: 'TRUCK_BOX',
      },
    })
  })

  test('số máy chủ không khai (trống, 0, kiểu thân lạ) là không có; thiếu một số của trục thì không có trục', async () => {
    const bare = {
      ...CONFIG,
      doorWidth: null,
      maxPayloadKg: 0,
      frontAxleLimitKg: null,
      rearAxleLimitKg: 0,
      emptyRearAxleLoadKg: null,
      obstacles: null,
      bodyStyle: 'SPACESHIP',
    }
    const { api } = fleet({ 'GET /api/vehicles/12': () => ok(VEHICLE), 'GET /api/vehicles/12/config': () => ok(bare) })
    const { payloadKg, facts } = await api.fetchVehicle('12')
    expect(payloadKg).toBeNull()
    expect(facts).toMatchObject({ door: null, axleCount: null, frontLimitKg: null, rearLimitKg: null, obstacles: [], bodyStyle: null })
  })

  test('không có xe là NOT_FOUND; loại xe không đọc được là lỗi của danh sách', async () => {
    const missing = fleet({ 'GET /api/vehicles/404': () => fail(404), 'GET /api/vehicles/404/config': () => fail(404) })
    expect(await failure(() => missing.api.fetchVehicle('404'))).toMatchObject({ code: 'NOT_FOUND' })
    const broken = fleet({ 'GET /api/vehicles': () => ok([VEHICLE]), 'GET /api/vehicle-types': () => fail(500) })
    expect(await failure(() => broken.api.fetchVehicles(ALL, 0))).toMatchObject({ status: 500 })
  })
})
