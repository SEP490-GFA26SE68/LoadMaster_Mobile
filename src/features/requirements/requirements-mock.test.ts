import { getMockDb, resetMockDb } from '@/data/mock-db'
import { MANAGER_EMAIL, PHUONG_NAM_MANAGER_EMAIL } from '@/test/office-flow'
import { clearStored, signInAs } from '@/test/render'

import { mockRequirementsApi } from './requirements-mock'

/* Nguồn kho mẫu của màn Yêu cầu giao trên seed của Long Bình. */

const ALL = { search: '', status: null, priority: null }
const api = mockRequirementsApi({ tripLinks: true })

beforeEach(() => {
  resetMockDb()
  clearStored()
})

test('hạn gần nhất trước', async () => {
  await signInAs(MANAGER_EMAIL)
  const { items, nextPage } = await api.fetchRequirements(ALL, 0)
  const deadlines = items.map((item) => Date.parse(item.deadline))
  expect(items.length).toBeGreaterThan(5)
  expect(deadlines).toEqual([...deadlines].sort((a, b) => a - b))
  expect(nextPage).toBeNull()
})

test('tìm bỏ dấu theo điểm đến, ghi chú; lọc theo ưu tiên và trạng thái', async () => {
  await signInAs(MANAGER_EMAIL)
  const found = await api.fetchRequirements({ ...ALL, search: 'hang gom' }, 0)
  expect(found.items.map((item) => item.id)).toEqual(['REQ-002'])
  const urgent = await api.fetchRequirements({ ...ALL, priority: 'URGENT' }, 0)
  expect(urgent.items.map((item) => item.id)).toContain('REQ-003')
  expect(urgent.items.every((item) => item.priority === 'URGENT')).toBe(true)
  const pending = await api.fetchRequirements({ ...ALL, status: 'PENDING' }, 0)
  expect(pending.items.map((item) => item.id)).toContain('REQ-001')
  expect(pending.items.every((item) => item.status === 'PENDING')).toBe(true)
})

test('chi tiết và kiện của yêu cầu', async () => {
  await signInAs(MANAGER_EMAIL)
  const detail = await api.fetchRequirement('REQ-002')
  expect(detail).toMatchObject({ priority: 'HIGH', note: 'Hàng gốm, giao trong giờ hành chính', packageCount: 2, tripId: null, droppedPackageCount: 0 })
  const packages = await api.fetchRequirementPackages([...detail.packageIds, 'PK-404'])
  expect(packages.map((pkg) => pkg.id)).toEqual(detail.packageIds)
  expect(packages.every((pkg) => pkg.requirementId === 'REQ-002')).toBe(true)
})

test('yêu cầu của công ty khác là không tìm thấy', async () => {
  await signInAs(PHUONG_NAM_MANAGER_EMAIL)
  await expect(api.fetchRequirement('REQ-002')).rejects.toMatchObject({ code: 'NOT_FOUND' })
})

test('chưa đăng nhập thì không đọc được gì', async () => {
  getMockDb()
  await expect(api.fetchRequirements(ALL, 0)).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
})
