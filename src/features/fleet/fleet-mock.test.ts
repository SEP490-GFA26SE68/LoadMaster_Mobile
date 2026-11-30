import { resetMockDb } from '@/data/mock-db'
import { MANAGER_EMAIL, PHUONG_NAM_MANAGER_EMAIL } from '@/test/office-flow'
import { clearStored, signInAs } from '@/test/render'

import { mockFleetApi } from './fleet-mock'

/* Nguồn kho mẫu của màn Đội xe trên seed của Long Bình. */

const ALL = { search: '', status: null, typeId: null }
const api = mockFleetApi({ tripLinks: true })

beforeEach(() => {
  resetMockDb()
  clearStored()
})

test('xe của công ty theo tên, đủ trạng thái, loại xe, tải trọng', async () => {
  await signInAs(MANAGER_EMAIL)
  const { items, nextPage } = await api.fetchVehicles(ALL, 0)
  expect(items).toHaveLength(8)
  expect(nextPage).toBeNull()
  const byId = new Map(items.map((item) => [item.id, item]))
  expect(byId.get('VEHICLE-003')).toEqual({
    id: 'VEHICLE-003',
    name: 'Isuzu NQR 550 · 51C-284.19',
    status: 'in_use',
    typeName: 'Xe tải 5,5 tấn thùng 5,7 m',
    payloadKg: 5500,
    tripId: 'TRIP-010',
    maintenance: null,
  })
  expect(byId.get('VEHICLE-008')).toMatchObject({
    status: 'maintenance',
    typeName: null,
    tripId: null,
    maintenance: { note: 'Thay má phanh và bảo dưỡng định kỳ 20.000 km' },
  })
})

test('tìm bỏ dấu theo tên và biển số; lọc trạng thái, loại xe', async () => {
  await signInAs(MANAGER_EMAIL)
  expect((await api.fetchVehicles({ ...ALL, search: 'dong lanh' }, 0)).items.map((item) => item.id)).toEqual(['VEHICLE-004'])
  expect((await api.fetchVehicles({ ...ALL, search: '50H-118' }, 0)).items.map((item) => item.id)).toEqual(['VEHICLE-008'])
  expect((await api.fetchVehicles({ ...ALL, status: 'maintenance' }, 0)).items.map((item) => item.id)).toEqual(['VEHICLE-008'])
  expect((await api.fetchVehicles({ ...ALL, typeId: 'VT-004' }, 0)).items.map((item) => item.id)).toEqual(['VEHICLE-004'])
})

test('chi tiết: giới hạn trục của loại xe, vật cản đếm theo loại, khoảng hở chỉ khi khai', async () => {
  await signInAs(MANAGER_EMAIL)
  expect((await api.fetchVehicle('VEHICLE-004')).facts).toEqual({
    lengthCm: 600,
    widthCm: 210,
    heightCm: 200,
    door: { widthCm: 200, heightCm: 190 },
    clearanceCm: 2,
    axleCount: 2,
    frontLimitKg: 4000,
    rearLimitKg: 7400,
    obstacles: [{ type: 'COOLING_UNIT', count: 1 }],
    bodyStyle: null,
  })
  expect((await api.fetchVehicle('VEHICLE-001')).facts).toMatchObject({ axleCount: null, clearanceCm: null })
})

test('mỗi công ty chỉ thấy xe của mình', async () => {
  await signInAs(PHUONG_NAM_MANAGER_EMAIL)
  const { items } = await api.fetchVehicles(ALL, 0)
  expect(items.length).toBeGreaterThan(0)
  expect(items.every((item) => item.id.startsWith('VEHICLE-PN-'))).toBe(true)
  await expect(api.fetchVehicle('VEHICLE-003')).rejects.toMatchObject({ code: 'NOT_FOUND' })
})

test('chưa đăng nhập thì kho không trả gì', async () => {
  await expect(api.fetchVehicles(ALL, 0)).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
})
