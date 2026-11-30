import { companyWarehousesCapabilities } from '@/features/company-warehouses/company-warehouses-api'

import { SHORTCUTS, visibleShortcuts } from './shortcuts'

jest.mock('@/features/company-warehouses/company-warehouses-api', () => ({ companyWarehousesCapabilities: jest.fn() }))

const labels = () => visibleShortcuts(SHORTCUTS, () => true).map((shortcut) => shortcut.label)

test('Kho bãi chỉ có ô khi nguồn có danh mục kho', () => {
  jest.mocked(companyWarehousesCapabilities).mockReturnValue({ warehouses: false })
  expect(labels()).not.toContain('warehouses')
  jest.mocked(companyWarehousesCapabilities).mockReturnValue({ warehouses: true })
  expect(labels()).toContain('warehouses')
})

test('thiếu quyền thì không có ô', () => {
  jest.mocked(companyWarehousesCapabilities).mockReturnValue({ warehouses: true })
  expect(visibleShortcuts(SHORTCUTS, (permission) => permission === 'fleet.view').map((shortcut) => shortcut.label)).toEqual(['fleet'])
})
