import { getMockDb, resetMockDb } from '@/data/mock-db'
import { isMockDbError } from '@/lib/mock-db/errors'
import { clearStored, signInAs } from '@/test/render'
import { PHUONG_NAM_MANAGER_EMAIL } from '@/test/office-flow'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { mockPackageTypesApi } from './package-types-mock'
import type { PackageTypeFields } from './package-types-model'

/* Danh mục loại kiện trên seed của Long Bình. */

const api = mockPackageTypesApi()

const FIELDS: PackageTypeFields = {
  code: null,
  name: 'Thùng thử',
  lengthCm: 60,
  widthCm: 40,
  heightCm: 30.5,
  weightKg: 12,
  maxStackWeightKg: 36,
  fragile: false,
  rotationAllowed: false,
  axes: null,
}

async function codeOf(run: () => Promise<unknown>): Promise<string> {
  try {
    await run()
  } catch (error) {
    return isMockDbError(error) ? error.code : String(error)
  }
  return 'không lỗi'
}

beforeEach(async () => {
  resetMockDb()
  clearStored()
  await signInAs(WAREHOUSE_EMAIL)
})

test('kho mẫu không có mã loại, trục xoay; nhận số cm lẻ', () => {
  expect(api.capabilities).toEqual({ codes: false, rotationAxes: false, wholeCentimetres: false })
})

test('danh sách theo tên, tìm bỏ dấu', async () => {
  const all = await getMockDb().listPackageTypes()
  const { items } = await api.fetchTypes({ search: '' }, 0)
  expect(items).toHaveLength(Math.min(20, all.length))
  const names = items.map((item) => item.name)
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'vi')))

  const first = all[0]
  const found = await api.fetchTypes({ search: first?.id ?? '' }, 0)
  expect(found.items.map((item) => item.id)).toEqual([first?.id])
  expect((await api.fetchTypes({ search: 'khong co loai nay' }, 0)).items).toEqual([])
})

test('chỉ thấy loại kiện của công ty mình', async () => {
  await signInAs(PHUONG_NAM_MANAGER_EMAIL)
  const { items } = await api.fetchTypes({ search: '' }, 0)
  expect(items.every((item) => item.id.startsWith('PT-PN-'))).toBe(true)
})

test('thêm: không cho xoay chỉ còn hướng gốc, tải trên theo form', async () => {
  const made = await api.createType(FIELDS)
  expect(made).toMatchObject({ code: null, heightCm: 30.5, maxStackWeightKg: 36, fragile: false, rotationAllowed: false, axes: null })
  expect(await getMockDb().getPackageType(made.id)).toMatchObject({
    allowedOrientations: ['LWH'],
    keepUpright: false,
    stackable: true,
    maxTopLoadKg: 36,
    fragilityLevel: 'NONE',
  })
})

test('loại dễ vỡ: không đặt gì lên trên, dù form còn số tải trên', async () => {
  const made = await api.createType({ ...FIELDS, fragile: true })
  expect(made).toMatchObject({ fragile: true, maxStackWeightKg: 0 })
  expect(await getMockDb().getPackageType(made.id)).toMatchObject({ stackable: false, maxTopLoadKg: 0, fragilityLevel: 'HIGH' })
})

test('không giới hạn tải trên đi một vòng vẫn là không giới hạn', async () => {
  const open = await api.createType({ ...FIELDS, maxStackWeightKg: null })
  expect(open.maxStackWeightKg).toBeNull()
  expect(await getMockDb().getPackageType(open.id)).toMatchObject({ stackable: true, maxTopLoadKg: 50_000 })
  expect((await api.updateType(open.id, { ...open, name: 'Thùng thử 2' })).maxStackWeightKg).toBeNull()
})

test('sửa tên không đụng tới luật xếp đang lưu; đổi luật nào thì chỉ luật đó đổi', async () => {
  const made = await getMockDb().createPackageType({
    name: 'Tủ đứng',
    lengthCm: 60,
    widthCm: 55,
    heightCm: 120,
    weightKg: 62,
    fragilityLevel: 'MEDIUM',
    allowedOrientations: ['WLH', 'LWH'],
    keepUpright: true,
    stackable: true,
    maxTopLoadKg: 20,
    maxStackCount: 2,
  })
  const item = await api.fetchType(made.id)
  const kept = { fragilityLevel: 'MEDIUM', allowedOrientations: ['WLH', 'LWH'], keepUpright: true, maxStackCount: 2, stackable: true, maxTopLoadKg: 20 }

  await api.updateType(made.id, { ...item, name: 'Tủ đứng 2 cánh' })
  expect(await getMockDb().getPackageType(made.id)).toMatchObject({ ...kept, name: 'Tủ đứng 2 cánh' })

  await api.updateType(made.id, { ...item, maxStackWeightKg: 0 })
  expect(await getMockDb().getPackageType(made.id)).toMatchObject({ ...kept, stackable: false, maxTopLoadKg: 0 })
})

test('xoá loại chưa có kiện nào; loại còn kiện thì kho từ chối', async () => {
  const made = await api.createType(FIELDS)
  await api.deleteType(made.id)
  expect(await codeOf(() => api.fetchType(made.id))).toBe('NOT_FOUND')

  const used = (await getMockDb().listPackages()).find((pkg) => pkg.packageTypeId !== undefined)?.packageTypeId ?? ''
  expect(await codeOf(() => api.deleteType(used))).toBe('PACKAGE_TYPE_IN_USE')
})

test('chưa đăng nhập thì không đọc, không ghi', async () => {
  clearStored()
  resetMockDb()
  expect(await codeOf(() => api.fetchTypes({ search: '' }, 0))).toBe('NOT_SIGNED_IN')
  expect(await codeOf(() => api.createType(FIELDS))).toBe('NOT_SIGNED_IN')
})
