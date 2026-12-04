import { getMockDb, resetMockDb } from '@/data/mock-db'
import { MANAGER_EMAIL, PHUONG_NAM_MANAGER_EMAIL } from '@/test/office-flow'
import { clearStored, signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { mockPackagesApi } from './packages-mock'

/* Nguồn kho mẫu của Kho kiện trên seed của Long Bình. */

const ALL = { search: '', status: null, handlingClass: null, flag: null }
const api = mockPackagesApi({ tripLinks: true, requirementLinks: true })

beforeEach(() => {
  resetMockDb()
  clearStored()
})

test('mới nhất trước, mỗi lần một trang', async () => {
  await signInAs(MANAGER_EMAIL)
  const first = await api.fetchPackages(ALL, 0)
  expect(first.items[0]?.id).toBe('PK-0088')
  expect(first.items).toHaveLength(20)
  expect(first.nextPage).toBe(1)
  const second = await api.fetchPackages(ALL, 1)
  expect(second.items[0]?.id).toBe('PK-0068')
})

test('tìm bỏ dấu theo điểm đến và mã; lọc theo trạng thái, loại hàng, cờ', async () => {
  await signInAs(MANAGER_EMAIL)
  const amata = await api.fetchPackages({ ...ALL, search: 'bien hoa am-bha' }, 0)
  expect(amata.items).toHaveLength(5)
  expect(amata.items.every((item) => item.packageCode.startsWith('AM-BHA-2609'))).toBe(true)
  const fragile = await api.fetchPackages({ ...ALL, search: 'phu bai', handlingClass: 'FRAGILE', status: 'IMPORTED' }, 0)
  expect(fragile.items).toHaveLength(5)
  const damaged = await api.fetchPackages({ ...ALL, flag: 'DAMAGED' }, 0)
  expect(damaged.items.map((item) => item.packageCode)).toEqual(['AM-BHA-2609-05', 'PKG-003-03'])
  expect((await api.fetchPackages({ ...ALL, search: 'phu bai', handlingClass: 'HAZARDOUS' }, 0)).items).toEqual([])
})

test('chi tiết: yêu cầu giao đang giữ kiện, chuyến và điểm giao', async () => {
  await signInAs(MANAGER_EMAIL)
  const { items } = await api.fetchPackages({ ...ALL, search: 'phu bai' }, 0)
  const held = items.find((item) => item.requirementId === 'REQ-002')
  expect(await api.fetchPackage(held?.id ?? '')).toMatchObject({ requirementId: 'REQ-002', trip: null })

  const assigned = (await getMockDb().listPackages()).find((pkg) => pkg.tripId === 'TRIP-2026-0914')
  const detail = await api.fetchPackage(assigned?.id ?? '')
  expect(detail.trip).toMatchObject({ id: 'TRIP-2026-0914', stop: { number: expect.any(Number) } })
  expect(detail.qrToken).toBe(assigned?.qrToken)
})

test('lịch sử mới nhất trước, kèm tên người làm', async () => {
  await signInAs(MANAGER_EMAIL)
  const [damaged] = (await api.fetchPackages({ ...ALL, flag: 'DAMAGED' }, 0)).items
  const history = await api.fetchPackageHistory(damaged?.id ?? '')
  expect(history.map((line) => line.kind)).toEqual(['flagged', 'created'])
  expect(history[0]).toMatchObject({ flag: 'DAMAGED', actorName: expect.any(String) })
  expect(history[1]).toMatchObject({ source: 'IMPORT' })
})

test('kiện của công ty khác là không tìm thấy', async () => {
  await signInAs(PHUONG_NAM_MANAGER_EMAIL)
  await expect(api.fetchPackage('PK-0088')).rejects.toMatchObject({ code: 'NOT_FOUND' })
  await expect(api.fetchPackageHistory('PK-0088')).rejects.toMatchObject({ code: 'NOT_FOUND' })
})

test('chưa đăng nhập thì không đọc được gì', async () => {
  getMockDb()
  await expect(api.fetchPackages(ALL, 0)).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
})

test('kho mẫu lọc được mọi trạng thái và cả hai cờ; không có nhãn, tên hàng, luật xếp và không bắt buộc yêu cầu giao', () => {
  expect(api.capabilities.statuses).toContain('STAGED')
  expect(api.capabilities.flags).toEqual(['NOT_FOUND', 'DAMAGED'])
  expect(api.capabilities).toMatchObject({ requiresRequirement: false, cargoNotes: false, labels: false, editableStatuses: ['IMPORTED'] })
})

describe('thêm, sửa kiện', () => {
  const FIELDS = {
    packageCode: 'KHO-01',
    name: null,
    typeId: null,
    size: { lengthCm: 60, widthCm: 40, heightCm: 40 },
    weightKg: 18,
    handlingClass: 'STANDARD',
    destination: 'KCN Amata, Biên Hoà',
    note: null,
    rules: null,
  } as const

  test('thêm nhiều kiện đánh số theo mã, thêm một kiện giữ nguyên mã', async () => {
    await signInAs(WAREHOUSE_EMAIL)
    const created = await api.createPackages({ ...FIELDS, quantity: 2, requirementId: null })
    expect(created.map((item) => item.packageCode)).toEqual(['KHO-01-001', 'KHO-01-002'])
    const [single] = await api.createPackages({ ...FIELDS, packageCode: 'KHO-02', quantity: 1, requirementId: null })
    expect(single).toMatchObject({ packageCode: 'KHO-02', status: 'IMPORTED', lengthCm: 60 })
    expect((await api.fetchPackages(ALL, 0)).items[0]?.id).toBe(single?.id)
  })

  test('chọn loại kiện thì lấy kích thước của loại', async () => {
    await signInAs(WAREHOUSE_EMAIL)
    const [type] = await api.fetchTypeOptions()
    const [created] = await api.createPackages({ ...FIELDS, typeId: type?.id ?? '', size: null, quantity: 1, requirementId: null })
    expect(created).toMatchObject({ typeName: type?.name, lengthCm: type?.lengthCm, widthCm: type?.widthCm, heightCm: type?.heightCm })
  })

  test('sửa kiện đã nhập; bỏ loại kiện được', async () => {
    await signInAs(WAREHOUSE_EMAIL)
    const [type] = await api.fetchTypeOptions()
    const [created] = await api.createPackages({ ...FIELDS, typeId: type?.id ?? '', size: null, quantity: 1, requirementId: null })
    const id = created?.id ?? ''
    expect(await api.fetchPackage(id)).toMatchObject({ typeId: type?.id, rules: null })
    const updated = await api.updatePackage(id, { ...FIELDS, packageCode: 'KHO-09', weightKg: 20 })
    expect(updated).toMatchObject({ packageCode: 'KHO-09', weightKg: 20, typeName: null, lengthCm: 60 })
    expect(await api.fetchPackage(id)).toMatchObject({ typeId: null })
  })

  test('kiện đã vào chuyến thì không sửa; nhãn PDF chỉ có ở máy chủ', async () => {
    await signInAs(WAREHOUSE_EMAIL)
    const assigned = (await getMockDb().listPackages()).find((pkg) => pkg.status === 'ASSIGNED')
    await expect(api.updatePackage(assigned?.id ?? '', FIELDS)).rejects.toMatchObject({ code: 'PACKAGE_UNAVAILABLE' })
    await expect(api.fetchLabels(['PK-0088'])).rejects.toMatchObject({ code: 'NOT_SUPPORTED' })
    await expect(api.fetchTripLabels('TRIP-2026-0914')).rejects.toMatchObject({ code: 'NOT_SUPPORTED' })
  })

  test('kho mẫu thêm kiện không qua yêu cầu giao', async () => {
    await signInAs(WAREHOUSE_EMAIL)
    expect(await api.fetchPendingRequirements()).toEqual([])
  })
})
