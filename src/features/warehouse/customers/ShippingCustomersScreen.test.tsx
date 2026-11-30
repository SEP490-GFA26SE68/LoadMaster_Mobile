import { act, configure, fireEvent, screen } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import type { RefreshControlProps } from 'react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { fetchShippingCustomers } from './customers-api'
import type { ShippingCustomer } from './customers-model'
import { ShippingCustomersScreen } from './ShippingCustomersScreen'

/* Màn Khách gửi hàng của nhân viên kho trên nguồn giả: kho mẫu không có khách hàng. */

jest.mock('./customers-api', () => ({
  shippingCustomersCapabilities: jest.fn(() => ({ customers: true })),
  fetchShippingCustomers: jest.fn(),
}))

configure({ asyncUtilTimeout: 5000 })

const DIEN_MAY: ShippingCustomer = {
  id: '5',
  name: 'Điện máy Xanh',
  requirements: [
    { id: '31', destination: '12 Phạm Văn Thuận, Biên Hoà', status: 'PENDING', received: 1, expected: 4 },
    { id: '32', destination: 'Kho Amata', status: 'IN_TRIP', received: 6, expected: 4 },
    { id: '33', destination: 'Kho Tân An', status: 'ASSIGNED', received: 2, expected: 2 },
  ],
}
const UNKNOWN: ShippingCustomer = {
  id: 'unknown-40',
  name: null,
  requirements: [{ id: '40', destination: 'KCN Phú Tài', status: 'PARTIAL', received: 3, expected: null }],
}

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.mocked(fetchShippingCustomers).mockReset().mockResolvedValue([DIEN_MAY, UNKNOWN])
})

const open = () => renderOfficeScreen(<ShippingCustomersScreen />, { email: WAREHOUSE_EMAIL })
const customer = (name: RegExp) => screen.findByRole('button', { name })

async function pullToRefresh() {
  const list = screen.root?.queryAll((node) => node.type === 'RCTScrollView' && node.props.refreshControl != null)[0]
  const control: ReactElement<RefreshControlProps> | undefined = list?.props.refreshControl
  await act(async () => control?.props.onRefresh?.())
}

test('mỗi khách một dòng kèm số yêu cầu, chưa mở sẵn khách nào', async () => {
  await open()
  expect(await customer(/^Điện máy Xanh, 3 yêu cầu giao$/)).toBeCollapsed()
  expect(await customer(/^Chưa có tên khách hàng, 1 yêu cầu giao$/)).toBeCollapsed()
  expect(screen.queryByText('Yêu cầu giao #31')).toBeNull()
})

test('mở một khách: từng yêu cầu có trạng thái, điểm giao, số kiện đã nhận và phần còn lại', async () => {
  await open()
  await fireEvent.press(await customer(/^Điện máy Xanh/))
  expect(await customer(/^Điện máy Xanh/)).toBeExpanded()

  expect(screen.getByRole('header', { name: 'Yêu cầu giao #31' })).toBeOnTheScreen()
  expect(screen.getByText('Chờ tiếp nhận')).toBeOnTheScreen()
  expect(screen.getByText('Điểm giao: 12 Phạm Văn Thuận, Biên Hoà')).toBeOnTheScreen()
  expect(screen.getByText('1 / 4 kiện')).toBeOnTheScreen()
  expect(screen.getByText('Còn 3 kiện dự kiến')).toBeOnTheScreen()
  expect(screen.getByText('6 / 4 kiện')).toBeOnTheScreen()
  expect(screen.getByText('Vượt dự kiến 2 kiện')).toBeOnTheScreen()
  expect(screen.getByText('Đã nhận đủ số kiện dự kiến')).toBeOnTheScreen()

  const bars = screen.getAllByRole('progressbar')
  expect(bars.map((bar) => bar.props.accessibilityValue.now)).toEqual([25, 100, 100])
})

test('yêu cầu không có số kiện dự kiến: chỉ số đã nhận, không thanh tiến độ', async () => {
  await open()
  await fireEvent.press(await customer(/^Chưa có tên khách hàng/))
  expect(screen.getByText('Đã nhận 3 kiện')).toBeOnTheScreen()
  expect(screen.getByText('Không có số kiện dự kiến')).toBeOnTheScreen()
  expect(screen.getByText('Giao thiếu')).toBeOnTheScreen()
  expect(screen.queryByRole('progressbar')).toBeNull()
})

test('mỗi lúc chỉ mở một khách; chạm lại thì đóng', async () => {
  await open()
  await fireEvent.press(await customer(/^Điện máy Xanh/))
  await fireEvent.press(await customer(/^Chưa có tên khách hàng/))
  expect(await customer(/^Điện máy Xanh/)).toBeCollapsed()
  expect(screen.queryByText('Yêu cầu giao #31')).toBeNull()
  expect(screen.getByText('Yêu cầu giao #40')).toBeOnTheScreen()

  await fireEvent.press(await customer(/^Chưa có tên khách hàng/))
  expect(screen.queryByText('Yêu cầu giao #40')).toBeNull()
})

test('chỉ xem: không nút thêm, sửa, xoá; nút quay lại về kho kiện', async () => {
  await open()
  await customer(/^Điện máy Xanh/)
  for (const name of [/thêm/i, /^sửa/i, /^xoá/i]) expect(screen.queryByRole('button', { name })).toBeNull()
  router.canGoBack.mockReturnValueOnce(false)
  await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }))
  expect(router.replace).toHaveBeenCalledWith('/packages')
})

test('chưa khách nào có yêu cầu giao', async () => {
  jest.mocked(fetchShippingCustomers).mockResolvedValue([])
  await open()
  expect(await screen.findByText('Chưa có khách hàng nào có yêu cầu giao.')).toBeOnTheScreen()
})

test('đọc lỗi thì nói lý do và thử lại được', async () => {
  jest.mocked(fetchShippingCustomers).mockRejectedValueOnce(new ApiError('NETWORK_ERROR'))
  await open()
  expect(await screen.findByText('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }))
  expect(await customer(/^Điện máy Xanh/)).toBeOnTheScreen()
})

test('đọc lại lỗi thì giữ danh sách kèm lý do', async () => {
  await open()
  await customer(/^Điện máy Xanh/)
  jest.mocked(fetchShippingCustomers).mockRejectedValue(new ApiError('NETWORK_ERROR'))
  await pullToRefresh()
  expect(await screen.findByText('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')).toBeOnTheScreen()
  expect(await customer(/^Điện máy Xanh/)).toBeOnTheScreen()
})
