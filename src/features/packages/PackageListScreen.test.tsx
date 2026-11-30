import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { fetchPackages, packagesCapabilities } from './packages-api'
import { PackageListScreen } from './PackageListScreen'

/* Danh sách Kho kiện của quản lý công ty trên seed của Long Bình. */

jest.mock('./packages-api', () => {
  const actual = jest.requireActual<typeof import('./packages-api')>('./packages-api')
  return { ...actual, packagesCapabilities: jest.fn(actual.packagesCapabilities), fetchPackages: jest.fn(actual.fetchPackages) }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const open = () => renderOfficeScreen(<PackageListScreen />, { email: MANAGER_EMAIL })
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
  jest.mocked(packagesCapabilities).mockReturnValue({
    statuses: ['IMPORTED', 'LOADED'],
    flags: [],
    tripLinks: false,
    requirementLinks: false,
    requiresRequirement: false,
    cargoNotes: false,
    labels: false,
    editableStatuses: [],
  })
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
