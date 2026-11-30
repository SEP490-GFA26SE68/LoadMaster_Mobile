import { failure, fail, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpPackagesApi } from './packages-http'

/* Nguồn máy chủ của Kho kiện trên máy chủ giả: tìm, lọc, sắp ở máy chủ; lịch sử là nhật ký của máy chủ về kiện. */

const PACKAGE = {
  id: 7001,
  packageCode: ' DMX-01 ',
  packageName: 'Tủ lạnh 180L',
  packageTypeName: 'Thùng lớn',
  trackingBarcode: '8938505970017',
  qrToken: '0f8fad5b-d9cb-469f-a165-70867728950e',
  actualLength: '60.04',
  actualWidth: 55,
  actualHeight: 120,
  actualWeightKg: '62.505',
  handlingClass: 'FRAGILE',
  destination: 'KCN Amata, Biên Hoà',
  status: 'PLANNED',
  flag: null,
  note: '  Để đứng  ',
  deliveryRequirementId: 31,
  customerName: 'Điện máy Xanh',
}

const ALL = { search: '', status: null, handlingClass: null, flag: null }

function packages(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpPackagesApi({ requirementLinks: true, client: () => client }) }
}

describe('danh sách', () => {
  test('mới nhất trước, bỏ bộ lọc trống, đổi sang dòng của màn', async () => {
    const { calls, api } = packages({ 'GET /api/packages': () => ok([PACKAGE]) })
    const page = await api.fetchPackages(ALL, 0)
    expect(calls[0]?.query).toEqual({ sortBy: 'id', sortDir: 'DESC', page: '0', size: '20' })
    expect(page.nextPage).toBeNull()
    expect(page.items).toEqual([
      {
        id: '7001',
        packageCode: 'DMX-01',
        name: 'Tủ lạnh 180L',
        lengthCm: 60,
        widthCm: 55,
        heightCm: 120,
        weightKg: 62.51,
        handlingClass: 'FRAGILE',
        destination: 'KCN Amata, Biên Hoà',
        status: 'ASSIGNED',
        flags: [],
        typeName: 'Thùng lớn',
        customerName: 'Điện máy Xanh',
        requirementId: '31',
      },
    ])
  })

  test('trạng thái của app gửi bằng mã của máy chủ; loại hàng và chữ tìm đi cùng', async () => {
    const { calls, api } = packages({ 'GET /api/packages': () => ok([]) })
    await api.fetchPackages({ search: ' biên hoà ', status: 'IMPORTED', handlingClass: 'REFRIGERATED', flag: null }, 2)
    expect(calls[0]?.query).toEqual({
      search: 'biên hoà',
      status: 'PENDING',
      handlingClass: 'REFRIGERATED',
      sortBy: 'id',
      sortDir: 'DESC',
      page: '2',
      size: '20',
    })
  })

  test('kiện đã huỷ không có ở danh sách', async () => {
    const { api } = packages({ 'GET /api/packages': () => ok([{ ...PACKAGE, status: 'CANCELLED' }, { ...PACKAGE, id: 7002, flag: 'DAMAGED', status: 'PENDING' }]) })
    const { items } = await api.fetchPackages(ALL, 0)
    expect(items.map(({ id, status, flags }) => ({ id, status, flags }))).toEqual([{ id: '7002', status: 'IMPORTED', flags: ['DAMAGED'] }])
  })

  test('máy chủ không lọc theo cờ, không có trạng thái Đã soạn và Đang vận chuyển', () => {
    expect(packages({}).api.capabilities).toEqual({
      statuses: ['IMPORTED', 'ASSIGNED', 'LOADED', 'DELIVERED', 'RETURNED'],
      flags: [],
      tripLinks: false,
      requirementLinks: true,
      requiresRequirement: true,
      cargoNotes: true,
      labels: true,
      editableStatuses: ['IMPORTED', 'ASSIGNED'],
    })
  })
})

describe('chi tiết', () => {
  test('một kiện kèm mã vạch, mã QR, ghi chú; máy chủ không trả chuyến', async () => {
    const { api } = packages({ 'GET /api/packages/7001': () => ok(PACKAGE) })
    const detail = await api.fetchPackage('7001')
    expect(detail).toMatchObject({ id: '7001', qrToken: PACKAGE.qrToken, barcode: '8938505970017', note: 'Để đứng', requirementId: '31' })
    expect('trip' in detail).toBe(false)
  })

  test('kiện không có, hay kiện đã huỷ, là không tìm thấy', async () => {
    const { api } = packages({ 'GET /api/packages/1': () => fail(404), 'GET /api/packages/2': () => ok({ ...PACKAGE, id: 2, status: 'CANCELLED' }) })
    expect(await failure(() => api.fetchPackage('1'))).toMatchObject({ code: 'NOT_FOUND' })
    expect(await failure(() => api.fetchPackage('2'))).toMatchObject({ code: 'NOT_FOUND' })
  })
})

describe('lịch sử', () => {
  const entry = (id: number, actionType: string, newValues: Record<string, unknown> | null, rest = {}) => ({
    id,
    actionType,
    entityName: 'CargoPackage',
    entityId: '7001',
    userName: 'Lê Văn Kho',
    oldValues: null,
    newValues,
    createdAt: '2026-11-29T02:15:30.123456Z',
    ...rest,
  })

  async function history(rows: readonly unknown[]) {
    const { api } = packages({ 'GET /api/packages/7001/history': () => ok(rows) })
    return api.fetchPackageHistory('7001')
  }

  test('giữ thứ tự của máy chủ, kèm giờ và người làm; việc của hệ thống không có người làm', async () => {
    const lines = await history([entry(12, 'WAREHOUSE_STAGED', { packageId: 7001, method: 'QR' }), entry(11, 'PACKAGE_FOUND', null, { userName: null })])
    expect(lines).toEqual([
      { id: '12', at: '2026-11-29T02:15:30.123Z', actorName: 'Lê Văn Kho', kind: 'action', action: 'WAREHOUSE_STAGED', details: [] },
      { id: '11', at: '2026-11-29T02:15:30.123Z', actorName: null, kind: 'action', action: 'PACKAGE_FOUND', details: [] },
    ])
  })

  test('tham số có nhãn thành chi tiết; mã app không biết bị bỏ', async () => {
    const lines = await history([
      entry(1, 'STAGING_SHORTAGE_RESOLVED', { decision: 'DROP' }),
      entry(2, 'LOADING_DAMAGE_REPORTED', { outcome: 'REPLANNED', restingCount: 2 }),
      entry(3, 'DELIVERY_ISSUE_REPORTED', { kind: 'REFUSED' }),
      entry(4, 'MANUAL_CONFIRM_REQUESTED', { step: 'STAGING', reason: 'LABEL_DAMAGED' }),
      entry(5, 'MANUAL_CONFIRM_REQUESTED', { reason: 'OTHER' }),
      entry(6, 'MANUAL_CONFIRM_REJECTED', { reason: 'Kiện không khớp ảnh' }),
      entry(7, 'PACKAGE_FLAG_CLEARED', { flag: 'NOT_FOUND' }),
      entry(8, 'STAGING_SHORTAGE_RESOLVED', { decision: 'SOMETHING_NEW' }),
    ])
    expect(lines.map((line) => line.kind === 'action' && line.details)).toEqual([
      [{ kind: 'decision', value: 'DROP' }],
      [{ kind: 'outcome', value: 'REPLANNED' }],
      [{ kind: 'issue', value: 'refused' }],
      [{ kind: 'step', value: 'STAGING' }, { kind: 'manualReason', value: 'LABEL_DAMAGED' }],
      [{ kind: 'step', value: 'UNLOADING' }, { kind: 'manualReason', value: 'OTHER' }],
      [{ kind: 'reason', value: 'Kiện không khớp ảnh' }],
      [{ kind: 'flag', value: 'NOT_FOUND' }],
      [],
    ])
  })

  test('loại việc app chưa có câu vẫn là một dòng, không mang mã thô', async () => {
    const [line] = await history([entry(9, 'PACKAGE_TELEPORTED', { packageId: 7001 })])
    expect(line).toMatchObject({ id: '9', kind: 'action', action: null, details: [] })
  })

  test('máy chủ không trả gì là chưa có việc nào', async () => {
    const { api } = packages({ 'GET /api/packages/7001/history': () => ok(null) })
    expect(await api.fetchPackageHistory('7001')).toEqual([])
  })
})
