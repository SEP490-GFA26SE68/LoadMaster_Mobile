import { companyWarehousesCapabilities } from '@/features/company-warehouses/company-warehouses-api'
import { tripClaimsAvailable } from '@/features/trips/claims/trip-claims-api'

import { SHORTCUTS, visibleShortcuts } from './shortcuts'

jest.mock('@/features/company-warehouses/company-warehouses-api', () => ({ companyWarehousesCapabilities: jest.fn() }))
jest.mock('@/features/trips/claims/trip-claims-api', () => ({ tripClaimsAvailable: jest.fn() }))

beforeEach(() => {
  jest.mocked(companyWarehousesCapabilities).mockReturnValue({ warehouses: true })
  jest.mocked(tripClaimsAvailable).mockReset().mockReturnValue(true)
})

const labels = () => visibleShortcuts(SHORTCUTS, () => true).map((shortcut) => shortcut.label)

test('Kho bãi chỉ có ô khi nguồn có danh mục kho', () => {
  jest.mocked(companyWarehousesCapabilities).mockReturnValue({ warehouses: false })
  expect(labels()).not.toContain('warehouses')
  jest.mocked(companyWarehousesCapabilities).mockReturnValue({ warehouses: true })
  expect(labels()).toContain('warehouses')
})

test('Phiếu xin chuyến chỉ có ô khi nguồn có phiếu xin chuyến', () => {
  jest.mocked(tripClaimsAvailable).mockReturnValue(false)
  expect(labels()).not.toContain('tripClaims')
  jest.mocked(tripClaimsAvailable).mockReturnValue(true)
  expect(labels()).toContain('tripClaims')
})

test('nguồn chưa nối là không có ô', () => {
  jest.mocked(tripClaimsAvailable).mockImplementation(() => {
    throw new Error('HTTP_NOT_WIRED')
  })
  expect(labels()).not.toContain('tripClaims')
})

test('thiếu quyền thì không có ô', () => {
  expect(visibleShortcuts(SHORTCUTS, (permission) => permission === 'fleet.view').map((shortcut) => shortcut.label)).toEqual(['fleet'])
})
