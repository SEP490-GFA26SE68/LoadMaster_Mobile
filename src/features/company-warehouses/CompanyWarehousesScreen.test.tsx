import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Linking } from 'react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { fetchCompanyWarehouses, fetchWarehouseStaff } from './company-warehouses-api'
import type { CompanyWarehouse } from './company-warehouses-model'
import { CompanyWarehousesScreen } from './CompanyWarehousesScreen'

/* Màn Kho bãi trên nguồn giả: kho mẫu không có danh mục kho. */

jest.mock('./company-warehouses-api', () => ({
  companyWarehousesCapabilities: jest.fn(() => ({ warehouses: true })),
  fetchCompanyWarehouses: jest.fn(),
  fetchWarehouseStaff: jest.fn(),
}))

configure({ asyncUtilTimeout: 5000 })

const LONG_BINH: CompanyWarehouse = {
  id: '7',
  name: 'Kho Long Bình',
  address: '12 Đường số 3, KCN Long Bình, Biên Hoà',
  location: { lat: 10.932, lng: 106.89 },
  isDefault: true,
  isActive: true,
}
const AMATA: CompanyWarehouse = { id: '9', name: 'Kho Amata', address: 'KCN Amata, Biên Hoà', location: null, isDefault: false, isActive: false }

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.spyOn(Linking, 'openURL').mockResolvedValue(true)
  jest.mocked(fetchCompanyWarehouses).mockReset().mockResolvedValue([LONG_BINH, AMATA])
  jest
    .mocked(fetchWarehouseStaff)
    .mockReset()
    .mockImplementation(async (id) =>
      id === '7'
        ? [
            { id: '31', name: 'Lê Văn Kho', accountActive: true },
            { id: '32', name: 'Phạm Thị Xếp', accountActive: false },
          ]
        : [])
})

const open = () => renderOfficeScreen(<CompanyWarehousesScreen />, { email: MANAGER_EMAIL })

test('mỗi kho có tên, mặc định / trạng thái, địa chỉ và người được gán', async () => {
  await open()
  expect(await screen.findByRole('header', { name: 'Kho Long Bình' })).toBeOnTheScreen()
  expect(screen.getByText('Kho mặc định')).toBeOnTheScreen()
  expect(screen.getByText('Đang hoạt động')).toBeOnTheScreen()
  expect(screen.getByText('Ngừng hoạt động')).toBeOnTheScreen()
  expect(screen.getByText('12 Đường số 3, KCN Long Bình, Biên Hoà')).toBeOnTheScreen()
  expect(await screen.findByLabelText('Lê Văn Kho')).toBeOnTheScreen()
  expect(screen.getByLabelText('Phạm Thị Xếp, Tài khoản không hoạt động')).toBeOnTheScreen()
  expect(await screen.findByText('Chưa có nhân viên nào được gán ở kho này.')).toBeOnTheScreen()
})

test('Chỉ đường mở Google Maps tới toạ độ của kho; kho chưa có toạ độ thì không có nút', async () => {
  await open()
  await fireEvent.press(await screen.findByRole('button', { name: 'Chỉ đường tới Kho Long Bình' }))
  expect(Linking.openURL).toHaveBeenCalledWith(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent('10.932,106.89')}`)
  expect(screen.queryByRole('button', { name: 'Chỉ đường tới Kho Amata' })).toBeNull()
})

test('chỉ xem: không có nút thêm, sửa, gán hay thu hồi', async () => {
  await open()
  await screen.findByRole('header', { name: 'Kho Long Bình' })
  for (const name of [/thêm/i, /sửa/i, /mặc định/i, /phân công/i, /thu hồi/i, /ngừng/i]) expect(screen.queryByRole('button', { name })).toBeNull()
})

test('nhân viên của một kho đọc lỗi thì nói ở đúng kho đó, thử lại là đọc lại', async () => {
  jest.mocked(fetchWarehouseStaff).mockImplementationOnce(() => Promise.reject(new ApiError('NETWORK_ERROR')))
  await open()
  const retry = 'Thử lại: nhân viên của Kho Long Bình'
  expect(await screen.findByText('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')).toBeOnTheScreen()
  expect(screen.getByRole('header', { name: 'Kho Amata' })).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: retry }))
  expect(await screen.findByLabelText('Lê Văn Kho')).toBeOnTheScreen()
  await waitFor(() => expect(screen.queryByRole('button', { name: retry })).toBeNull())
})

test('công ty chưa có kho; đọc lỗi thì có nút thử lại', async () => {
  jest.mocked(fetchCompanyWarehouses).mockResolvedValue([])
  const first = await open()
  expect(await screen.findByText('Công ty chưa đăng ký kho nào')).toBeOnTheScreen()
  await first.unmount()

  jest.mocked(fetchCompanyWarehouses).mockRejectedValue(new ApiError('SERVER_ERROR'))
  await open()
  expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeOnTheScreen()
})
