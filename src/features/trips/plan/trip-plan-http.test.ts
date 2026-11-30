import { fail, failure, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'
import { LOAD_PLAN, PLAN_TRIP, VEHICLE_CONFIG } from '@/test/trip-plan-dto'

import { httpTripPlanApi } from './trip-plan-http'

/*
 * Nguồn backend của màn Phương án 3D: tìm chuyến theo mã, `GET /api/trips/{mã số}/load-plans` rồi cấu hình xe của phương án. Khung 3D nhận
 * đúng dạng phương án kho (`GET /api/warehouse/tasks/{id}/plan`) vì bản nhúng của web chỉ đọc dạng đó.
 */

const PLANS = { tripId: 41, approvedPlanId: 8, plans: [{ ...LOAD_PLAN, id: 5, placements: [] }, LOAD_PLAN] }

const ROUTES: Routes = {
  'GET /api/trips': () => ok([PLAN_TRIP]),
  'GET /api/trips/41/detail': () => ok({ trip: PLAN_TRIP, stops: [] }),
  'GET /api/trips/41/load-plans': () => ok(PLANS),
  'GET /api/vehicles/7/config': () => ok(VEHICLE_CONFIG),
}

function plans(routes: Routes = {}) {
  const { calls, client } = fakeDriverBackend({ ...ROUTES, ...routes })
  return { calls, api: httpTripPlanApi({ client: () => client }) }
}

const planOf = (routes: Routes = {}) => plans(routes).api.fetchTripPlan('TRIP-0041')

describe('httpTripPlanApi', () => {
  test('lấy đúng phương án đã duyệt, kiện xếp theo thứ tự xếp', async () => {
    const { calls, api } = plans()
    const plan = await api.fetchTripPlan('TRIP-0041')
    expect(calls.map((call) => call.path)).toEqual(['/api/trips', '/api/trips/41/detail', '/api/trips/41/load-plans', '/api/vehicles/7/config'])
    expect(plan).toMatchObject({ code: 'TRIP-0041', vehicle: 'Hino 500 · 51C-123.45', plan: { id: '8', stale: false } })
    expect(plan.plan?.placements).toEqual([
      {
        id: '501',
        packageId: '31',
        name: 'LB-001',
        barcode: 'TB-001',
        packageCode: 'LB-001',
        qrToken: null,
        x: 100,
        y: 10,
        z: 0,
        lengthCm: 80,
        widthCm: 60,
        heightCm: 50,
        weightKg: 24.5,
        sequence: 1,
        stopSequence: 2,
        stopName: 'Kho Long Thành',
      },
      expect.objectContaining({ id: '502', name: 'LB-002', weightKg: null, sequence: 2, stopSequence: 1 }),
    ])
  })

  test('khung 3D nhận dạng phương án của kho, số là số thật', async () => {
    expect((await planOf()).plan?.session).toEqual({
      executionId: null,
      approved: true,
      stale: false,
      loadPlanId: 8,
      tripId: 41,
      tripCode: 'TRIP-0041',
      vehicleInfo: 'Hino 500',
      licensePlate: '51C-123.45',
      innerLength: 720,
      innerWidth: 235,
      innerHeight: 240,
      doorWidth: 220,
      doorHeight: 220,
      maxPayloadKg: 8000,
      bodyStyle: 'TRUCK_BOX',
      obstacles: VEHICLE_CONFIG.obstacles,
      totalPackages: 2,
      status: null,
      placements: [
        {
          placementId: 501,
          packageId: 31,
          packageName: 'LB-001',
          packageCode: 'LB-001',
          trackingBarcode: 'TB-001',
          qrToken: null,
          posX: 100,
          posY: 10,
          posZ: 0,
          packedLength: 80,
          packedWidth: 60,
          packedHeight: 50,
          rotation: 1,
          weightKg: 24.5,
          sequence: 1,
          stopId: 92,
          stopSequence: 2,
          stopName: 'Kho Long Thành',
          status: null,
        },
        expect.objectContaining({ placementId: 502, rotation: 0, sequence: 2, weightKg: null }),
      ],
    })
  })

  test('xe của phương án khác xe hiện tại của chuyến thì đọc xe của phương án', async () => {
    const { calls, api } = plans({
      'GET /api/trips/41/load-plans': () => ok({ ...PLANS, plans: [{ ...LOAD_PLAN, vehicleId: 9 }] }),
      'GET /api/vehicles/9/config': () => ok({ ...VEHICLE_CONFIG, vehicleId: 9, vehicleName: 'Isuzu NQR75', licensePlate: '60C-999.99' }),
    })
    expect((await api.fetchTripPlan('TRIP-0041')).vehicle).toBe('Isuzu NQR75 · 60C-999.99')
    expect(calls.map((call) => call.path)).not.toContain('/api/vehicles/7/config')
  })

  test('phương án cũ không ghi xe thì dùng xe của chuyến', async () => {
    const plan = await planOf({ 'GET /api/trips/41/load-plans': () => ok({ ...PLANS, plans: [{ ...LOAD_PLAN, vehicleId: null }] }) })
    expect(plan.plan?.session).toMatchObject({ innerLength: 720 })
  })

  test('xe không có vật cản là danh sách rỗng, không phải thiếu', async () => {
    const plan = await planOf({ 'GET /api/vehicles/7/config': () => ok({ ...VEHICLE_CONFIG, obstacles: null, bodyStyle: null }) })
    expect(plan.plan?.session).toMatchObject({ obstacles: [], bodyStyle: null })
  })

  test('kiện không có mã bên gửi thì gọi theo mã vạch, không có nữa thì mã kho kiện', async () => {
    const [first, second] = LOAD_PLAN.placements ?? []
    const plan = await planOf({
      'GET /api/trips/41/load-plans': () =>
        ok({ ...PLANS, plans: [{ ...LOAD_PLAN, placements: [{ ...first, packageCode: null }, { ...second, packageCode: ' ', trackingBarcode: null }] }] }),
    })
    expect(plan.plan?.placements.map((placement) => placement.name)).toEqual(['31', 'TB-002'])
  })

  test('chưa có phương án đã duyệt thì không đọc cấu hình xe', async () => {
    const { calls, api } = plans({ 'GET /api/trips/41/load-plans': () => ok({ ...PLANS, approvedPlanId: null }) })
    expect(await api.fetchTripPlan('TRIP-0041')).toEqual({ code: 'TRIP-0041', vehicle: 'Hino 500 · 51C-123.45', plan: null })
    expect(calls.map((call) => call.path)).not.toContain('/api/vehicles/7/config')
  })

  test('phương án lỗi thời thì không đưa hình học cho khung 3D', async () => {
    const plan = await planOf({ 'GET /api/trips/41/load-plans': () => ok({ ...PLANS, plans: [{ ...LOAD_PLAN, stale: true }] }) })
    expect(plan.plan).toMatchObject({ id: '8', stale: true, session: null })
  })

  test('không đọc được xe thì vẫn có danh sách kiện, chỉ mất khung 3D', async () => {
    const plan = await planOf({ 'GET /api/vehicles/7/config': () => fail(404, 'VEHICLE_NOT_FOUND') })
    expect(plan.plan?.session).toBeNull()
    expect(plan.plan?.placements).toHaveLength(2)
    expect(plan.vehicle).toBe('Hino 500 · 51C-123.45')
  })

  test('chỗ xếp thiếu số đo là dữ liệu hỏng, không điền 0', async () => {
    const [first] = LOAD_PLAN.placements ?? []
    const routes: Routes = { 'GET /api/trips/41/load-plans': () => ok({ ...PLANS, plans: [{ ...LOAD_PLAN, placements: [{ ...first, posX: null }] }] }) }
    expect((await failure(() => planOf(routes))).code).toBe('SERVER_ERROR')
  })

  test('máy chủ lỗi lúc đọc phương án hay đọc xe thì báo lỗi, không coi là thiếu', async () => {
    const broken = () => fail(500, 'INTERNAL_ERROR')
    expect((await failure(() => planOf({ 'GET /api/trips/41/load-plans': broken }))).code).toBe('INTERNAL_ERROR')
    expect((await failure(() => planOf({ 'GET /api/vehicles/7/config': broken }))).code).toBe('INTERNAL_ERROR')
  })
})
