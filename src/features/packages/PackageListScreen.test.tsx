import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { shippingCustomersCapabilities } from '@/features/warehouse/customers/customers-api'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { fetchLabels, fetchPackages, packagesCapabilities } from './packages-api'
import { PackageListScreen } from './PackageListScreen'
import type { PackagesCapabilities } from './packages-model'

/* Danh sách Kho kiện của quản lý công ty và của nhân viên kho trên seed của Long Bình. */

jest.mock('./packages-api', () => {
  const actual = jest.requireActual<typeof import('./packages-api')>('./packages-api')
  return { ...actual, packagesCapabilities: jest.fn(actual.packagesCapabilities), fetchPackages: jest.fn(actual.fetchPackages), fetchLabels: jest.fn() }
})

jest.mock('@/features/warehouse/customers/customers-api', () => ({
  shippingCustomersCapabilities: jest.fn(),
  fetchShippingCustomers: jest.fn(),
}))

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  const actual = jest.requireActual<typeof import('./packages-api')>('./packages-api')
  jest.mocked(packagesCapabilities).mockImplementation(actual.packagesCapabilities)
  jest.mocked(shippingCustomersCapabilities).mockReturnValue({ customers: false })
})

const open = () => renderOfficeScreen(<PackageListScreen />, { email: MANAGER_EMAIL })
const openTab = () => renderOfficeScreen(<PackageListScreen tab />, { email: WAREHOUSE_EMAIL })

/** Nguồn máy chủ: in được nhãn, sửa được kiện. */
const SERVER: PackagesCapabilities = {
  statuses: ['IMPORTED', 'LOADED'],
  flags: [],
  tripLinks: false,
  requirementLinks: true,
  requiresRequirement: true,
  cargoNotes: true,
  labels: true,
  editableStatuses: ['IMPORTED', 'ASSIGNED'],
}
const codes = () =>
  screen.queryAllByRole('button', { name: /, (Đã nhập|Đã gán chuyến|Đã soạn|Đã xếp|Đang vận chuyển|Đã giao|Hoàn trả), / })
    .map((card) => String(card.props.accessibilityLabel).split(', ')[0])

test('mỗi kiện đọc đủ mã, trạng thái, loại hàng, kích thước, khối lượng, điểm đến; chạm mở chi tiết', async () => {
  await open()
  const card = await screen.findByRole('button', { name: /^PT-QNH-2609-05, Đã nhập, Thường, 70 × 50 × 45 cm · 26 kg, KCN Phú Tài/ })
  await fireEvent.press(card)
  expect(router.push).toHaveBeenCalledWith({ pathname: '/company-packages/[packageId]', params: { packageId: 'PK-0088' } })
})

test('chỉ xem: không có nút thêm, nhập, sửa, xoá, gỡ cờ hay in nhãn', async () => {
  await open()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  for (const name of [/thêm kiện/i, /^nhập/i, /sửa/i, /^xoá/i, /gỡ cờ/i, /in nhãn/i]) expect(screen.queryByRole('button', { name })).toBeNull()
})

test('lọc theo cờ, loại hàng, trạng thái; không khớp thì nói rõ, Xoá lọc đưa danh sách về', async () => {
  await open()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  await fireEvent.press(screen.getByRole('tab', { name: 'Hư hỏng' }))
  await waitFor(() => expect(codes()).toEqual(['AM-BHA-2609-05', 'PKG-003-03']))
  await fireEvent.press(screen.getByRole('tab', { name: 'Dễ vỡ' }))
  expect(await screen.findByText('Không có kết quả khớp bộ lọc')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Xoá lọc' }))
  expect(await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('tab', { name: 'Đã gán chuyến' }))
  await waitFor(() => expect(codes().length).toBeGreaterThan(0))
  expect(codes()).not.toContain('PT-QNH-2609-05')
})

test('tìm bỏ dấu', async () => {
  await open()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  await fireEvent.changeText(screen.getByLabelText('Tìm kiện'), 'am-bha bien hoa')
  await waitFor(() => expect(codes()).toEqual(['AM-BHA-2609-05', 'AM-BHA-2609-04', 'AM-BHA-2609-03', 'AM-BHA-2609-02', 'AM-BHA-2609-01']))
})

test('nguồn không lọc theo cờ thì không có ô lọc cờ', async () => {
  jest.mocked(packagesCapabilities).mockReturnValue(SERVER)
  await open()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  expect(screen.queryByRole('tab', { name: 'Hư hỏng' })).toBeNull()
  expect(screen.getByRole('tab', { name: 'Đã xếp' })).toBeOnTheScreen()
  expect(screen.queryByRole('tab', { name: 'Đã soạn' })).toBeNull()
})

test('kho trống nói rõ; đọc lỗi có nút thử lại', async () => {
  jest.mocked(fetchPackages).mockResolvedValueOnce({ items: [], nextPage: null })
  const first = await open()
  expect(await screen.findByText('Chưa có kiện')).toBeOnTheScreen()
  await first.unmount()

  jest.mocked(fetchPackages).mockRejectedValueOnce(new ApiError('NETWORK_ERROR'))
  await open()
  await fireEvent.press(await screen.findByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })).toBeOnTheScreen()
})

test('quản lý công ty: nguồn máy chủ cũng không có nút thêm hay chọn để in nhãn', async () => {
  jest.mocked(packagesCapabilities).mockReturnValue(SERVER)
  await open()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  for (const name of [/thêm kiện/i, /in nhãn/i]) expect(screen.queryByRole('button', { name })).toBeNull()
  expect(screen.getByRole('button', { name: 'Quay lại' })).toBeOnTheScreen()
})

test('tab của nhân viên kho: không có nút quay lại; Thêm kiện mở form', async () => {
  await openTab()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  expect(screen.queryByRole('button', { name: 'Quay lại' })).toBeNull()
  await fireEvent.press(screen.getByRole('button', { name: 'Thêm kiện' }))
  expect(router.push).toHaveBeenCalledWith('/company-packages/new')
})

test('nguồn không dựng được nhãn thì không có nút chọn để in nhãn', async () => {
  await openTab()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  expect(screen.queryByRole('button', { name: 'Chọn để in nhãn' })).toBeNull()
})

test('chọn kiện rồi in nhãn đúng các kiện đã chọn', async () => {
  jest.mocked(packagesCapabilities).mockReturnValue(SERVER)
  jest.mocked(fetchLabels).mockResolvedValue(new Uint8Array([37, 80, 68, 70]))
  await openTab()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn để in nhãn' }))

  const first = screen.getByRole('checkbox', { name: /^PT-QNH-2609-05, / })
  expect(first).not.toBeChecked()
  expect(screen.getByText('Chạm vào kiện cần in nhãn.')).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'In nhãn (0)' })).toBeDisabled()
  expect(screen.queryByRole('button', { name: 'Thêm kiện' })).toBeNull()

  await fireEvent.press(first)
  await fireEvent.press(screen.getByRole('checkbox', { name: /^PT-QNH-2609-04, / }))
  expect(screen.getByRole('checkbox', { name: /^PT-QNH-2609-05, / })).toBeChecked()
  expect(router.push).not.toHaveBeenCalled()
  await fireEvent.press(screen.getByRole('checkbox', { name: /^PT-QNH-2609-04, / }))
  expect(screen.getByRole('checkbox', { name: /^PT-QNH-2609-04, / })).not.toBeChecked()
  await fireEvent.press(screen.getByRole('checkbox', { name: /^PT-QNH-2609-03, / }))

  await fireEvent.press(screen.getByRole('button', { name: 'In nhãn (2)' }))
  expect(await screen.findByText('Nhãn đã sẵn sàng')).toBeOnTheScreen()
  expect(fetchLabels).toHaveBeenCalledWith(['PK-0088', 'PK-0086'])
})

test('lọc trong lúc chọn giữ các kiện đã chọn; Thôi chọn bỏ hết', async () => {
  jest.mocked(packagesCapabilities).mockReturnValue(SERVER)
  await openTab()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn để in nhãn' }))
  await fireEvent.press(screen.getByRole('checkbox', { name: /^PT-QNH-2609-05, / }))
  await fireEvent.press(screen.getByRole('tab', { name: 'Dễ vỡ' }))
  await waitFor(() => expect(screen.queryByRole('checkbox', { name: /^PT-QNH-2609-05, / })).toBeNull())
  expect(screen.getByRole('button', { name: 'In nhãn (1)' })).toBeEnabled()

  await fireEvent.press(screen.getByRole('button', { name: 'Thôi chọn' }))
  expect(screen.queryByRole('checkbox')).toBeNull()
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn để in nhãn' }))
  expect(screen.getByRole('button', { name: 'In nhãn (0)' })).toBeDisabled()
})

test('loại kiện: nhân viên kho mở từ kho kiện; đang chọn kiện để in nhãn thì không có', async () => {
  jest.mocked(packagesCapabilities).mockReturnValue(SERVER)
  await openTab()
  await fireEvent.press(await screen.findByRole('button', { name: 'Loại kiện' }))
  expect(router.push).toHaveBeenCalledWith('/company-packages/types')
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn để in nhãn' }))
  expect(screen.queryByRole('button', { name: 'Loại kiện' })).toBeNull()
})

test('quản lý công ty không có lối vào loại kiện', async () => {
  await open()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  expect(screen.queryByRole('button', { name: 'Loại kiện' })).toBeNull()
})

test('khách gửi hàng: nhân viên kho mở từ kho kiện; đang chọn kiện để in nhãn thì không có', async () => {
  jest.mocked(packagesCapabilities).mockReturnValue(SERVER)
  jest.mocked(shippingCustomersCapabilities).mockReturnValue({ customers: true })
  await openTab()
  await fireEvent.press(await screen.findByRole('button', { name: 'Khách gửi hàng' }))
  expect(router.push).toHaveBeenCalledWith('/warehouse-customers')
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn để in nhãn' }))
  expect(screen.queryByRole('button', { name: 'Khách gửi hàng' })).toBeNull()
})

test('khách gửi hàng: nguồn không có thì không có nút; quản lý công ty không có lối vào', async () => {
  const tab = await openTab()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  expect(screen.queryByRole('button', { name: 'Khách gửi hàng' })).toBeNull()
  await tab.unmount()

  jest.mocked(shippingCustomersCapabilities).mockReturnValue({ customers: true })
  await open()
  await screen.findByRole('button', { name: /^PT-QNH-2609-05, / })
  expect(screen.queryByRole('button', { name: 'Khách gửi hàng' })).toBeNull()
})
