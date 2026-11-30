import { fireEvent, screen } from '@testing-library/react-native'
import { Boxes, ClipboardList, Truck, Warehouse } from 'lucide-react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import type { Shortcut } from '../shortcuts'
import { ShortcutGrid } from './ShortcutGrid'

/* Lưới lối tắt của tab Tổng quan: mỗi ô một màn chỉ xem; ô thiếu quyền hay nguồn dữ liệu không có thì không vẽ. */

const REQUIREMENTS: Shortcut = {
  label: 'requirements',
  href: '/company-requirements',
  icon: ClipboardList,
  permission: 'requirements.view',
}

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const renderGrid = (shortcuts: readonly Shortcut[]) =>
  renderOfficeScreen(<ShortcutGrid shortcuts={shortcuts} />, { email: MANAGER_EMAIL })

test('mỗi ô là một nút mở màn của nó', async () => {
  await renderGrid([
    REQUIREMENTS,
    { label: 'fleet', href: '/fleet', icon: Truck, permission: 'fleet.view', available: () => true },
  ])
  await fireEvent.press(await screen.findByRole('button', { name: 'Đội xe' }))
  expect(router.push).toHaveBeenLastCalledWith('/fleet')
  await fireEvent.press(screen.getByRole('button', { name: 'Yêu cầu giao' }))
  expect(router.push).toHaveBeenLastCalledWith('/company-requirements')
  expect(screen.getAllByRole('button')).toHaveLength(2)
})

test('ô thiếu quyền, ô nguồn không có và ô nguồn chưa nối thì không vẽ', async () => {
  await renderGrid([
    REQUIREMENTS,
    { label: 'fleet', href: '/fleet', icon: Truck, permission: 'driver.operate' },
    { label: 'warehouses', href: '/company-warehouses', icon: Warehouse, permission: 'companyWarehouses.manage', available: () => false },
    {
      label: 'packages',
      href: '/company-packages',
      icon: Boxes,
      permission: 'packages.view',
      available: () => {
        throw new ApiError('HTTP_NOT_WIRED')
      },
    },
  ])
  expect(await screen.findByRole('button', { name: 'Yêu cầu giao' })).toBeOnTheScreen()
  expect(screen.getAllByRole('button')).toHaveLength(1)
})
