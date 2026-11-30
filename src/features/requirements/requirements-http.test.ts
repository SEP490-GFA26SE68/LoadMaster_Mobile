import { failure, fakeDriverBackend, fail, ok, type Routes } from '@/test/driver-backend'

import { httpRequirementsApi } from './requirements-http'

/* Nguồn máy chủ của màn Yêu cầu giao trên máy chủ giả: tham số tìm, lọc, sắp; trạng thái "Giao thiếu"; kiện đọc từng mã. */

const REQUIREMENT = {
  id: 31,
  companyId: 2,
  customerId: 5,
  customerName: ' Điện máy Xanh ',
  destination: '12 Phạm Văn Thuận, Biên Hoà',
  destinationLat: 10.95,
  destinationLng: 106.84,
  deadline: '2026-12-04T17:00:00',
  priority: 'HIGH',
  expectedPackageCount: 4,
  receivedPackageCount: 2,
  packageIds: [7001, 7002],
  note: '  ',
  status: 'ASSIGNED',
  droppedPackageCount: 0,
  shortDelivered: false,
  tripId: 41,
  tripCode: 'TRIP-0041',
  createdBy: 9,
  createdAt: '2026-12-01T08:15:30.123456',
}

const PACKAGE = {
  id: 7001,
  packageCode: 'DMX-01',
  packageName: 'Tủ lạnh 180L',
  packageTypeName: 'Thùng lớn',
  actualLength: '60.04',
  actualWidth: 55,
  actualHeight: 120,
  actualWeightKg: '62.505',
  handlingClass: 'fragile',
  destination: 'Biên Hoà',
  status: 'PLANNED',
  flag: null,
  deliveryRequirementId: 31,
  customerName: 'Điện máy Xanh',
}

function requirements(routes: Routes, tripLinks = true) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpRequirementsApi({ tripLinks, client: () => client }) }
}

const ALL = { search: '', status: null, priority: null }

describe('httpRequirementsApi', () => {
  test('không có ô lọc "Đã giao": máy chủ không ghi trạng thái đó', () => {
    expect(requirements({}, false).api.capabilities).toEqual({ statuses: ['PENDING', 'ASSIGNED', 'IN_TRIP', 'PARTIAL'], tripLinks: false })
  })

  test('danh sách: hạn gần nhất trước, bỏ bộ lọc trống, đổi sang dòng của màn', async () => {
    const { calls, api } = requirements({ 'GET /api/delivery-requirements': () => ok([REQUIREMENT]) })
    const page = await api.fetchRequirements(ALL, 0)
    expect(calls[0]?.query).toEqual({ sortBy: 'deadline', sortDir: 'ASC', page: '0', size: '20' })
    expect(page).toEqual({
      items: [
        {
          id: '31',
          destinationName: '12 Phạm Văn Thuận, Biên Hoà',
          address: null,
          customerName: 'Điện máy Xanh',
          deadline: '2026-12-04T10:00:00.000Z',
          priority: 'HIGH',
          status: 'ASSIGNED',
          packageCount: 2,
          tripId: 'TRIP-0041',
        },
      ],
      nextPage: null,
    })
  })

  test('gửi từ khoá, trạng thái, ưu tiên và trang lên máy chủ', async () => {
    const rows = Array.from({ length: 20 }, (_, index) => ({ ...REQUIREMENT, id: index + 1 }))
    const { calls, api } = requirements({ 'GET /api/delivery-requirements': () => ok(rows) })
    const page = await api.fetchRequirements({ search: '  bien hoa ', status: 'PARTIAL', priority: 'URGENT' }, 2)
    expect(calls[0]?.query).toEqual({
      search: 'bien hoa',
      status: 'PARTIAL',
      priority: 'URGENT',
      sortBy: 'deadline',
      sortDir: 'ASC',
      page: '2',
      size: '20',
    })
    expect(page.nextPage).toBe(3)
  })

  test.each([
    ['còn trong chuyến', { shortDelivered: true, status: 'IN_TRIP' }, 'PARTIAL'],
    ['đã rời chuyến', { shortDelivered: true, status: 'PENDING', tripId: null, tripCode: null }, 'PENDING'],
    ['máy chủ cũ không trả cờ', { shortDelivered: undefined, status: 'IN_TRIP' }, 'IN_TRIP'],
  ])('yêu cầu có kiện bị kho bỏ, %s', async (_case, patch, status) => {
    const { api } = requirements({ 'GET /api/delivery-requirements': () => ok([{ ...REQUIREMENT, ...patch }]) })
    expect((await api.fetchRequirements(ALL, 0)).items[0]?.status).toBe(status)
  })

  test('chi tiết: ghi chú trống là không có, kèm số kiện dự kiến, số kiện bị bỏ và mã kiện', async () => {
    const { api } = requirements({ 'GET /api/delivery-requirements/31': () => ok({ ...REQUIREMENT, droppedPackageCount: 1 }) })
    expect(await api.fetchRequirement('31')).toMatchObject({
      id: '31',
      note: null,
      expectedPackageCount: 4,
      droppedPackageCount: 1,
      packageIds: ['7001', '7002'],
      createdAt: '2026-12-01T01:15:30.123Z',
    })
  })

  test('yêu cầu không còn hay của công ty khác là không tìm thấy', async () => {
    const { api } = requirements({})
    expect((await failure(() => api.fetchRequirement('99'))).code).toBe('NOT_FOUND')
  })

  test('kiện của yêu cầu: đổi đơn vị, bỏ kiện đã xoá và kiện đã huỷ', async () => {
    const { calls, api } = requirements({
      'GET /api/packages/7001': () => ok(PACKAGE),
      'GET /api/packages/7003': () => ok({ ...PACKAGE, id: 7003, status: 'CANCELLED' }),
    })
    expect(await api.fetchRequirementPackages(['7001', '7002', '7003'])).toEqual([
      {
        id: '7001',
        packageCode: 'DMX-01',
        name: 'Tủ lạnh 180L',
        lengthCm: 60,
        widthCm: 55,
        heightCm: 120,
        weightKg: 62.51,
        handlingClass: 'FRAGILE',
        destination: 'Biên Hoà',
        status: 'ASSIGNED',
        flags: [],
        typeName: 'Thùng lớn',
        customerName: 'Điện máy Xanh',
        requirementId: '31',
      },
    ])
    expect(calls.map((call) => call.path)).toEqual(['/api/packages/7001', '/api/packages/7002', '/api/packages/7003'])
  })

  test('máy chủ lỗi khi đọc một kiện thì cả lượt lỗi, không giấu kiện đó', async () => {
    const { api } = requirements({ 'GET /api/packages/7001': () => fail(500) })
    expect((await failure(() => api.fetchRequirementPackages(['7001']))).status).toBe(500)
  })
})
