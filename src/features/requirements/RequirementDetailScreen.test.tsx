import { configure, fireEvent, screen } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { RequirementDetailScreen } from './RequirementDetailScreen'
import { fetchRequirement, fetchRequirementPackages, requirementsCapabilities } from './requirements-api'
import type { RequirementDetail } from './requirements-model'

/* Chi tiết một yêu cầu giao: kho mẫu đi thật; phần riêng của máy chủ thay bằng bản giả. */

jest.mock('./requirements-api', () => {
  const actual = jest.requireActual<typeof import('./requirements-api')>('./requirements-api')
  return {
    ...actual,
    requirementsCapabilities: jest.fn(actual.requirementsCapabilities),
    fetchRequirement: jest.fn(actual.fetchRequirement),
    fetchRequirementPackages: jest.fn(actual.fetchRequirementPackages),
  }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

afterEach(() => jest.clearAllMocks())

const open = (id: string) => renderOfficeScreen(<RequirementDetailScreen requirementId={id} />, { email: MANAGER_EMAIL })

const SERVER: RequirementDetail = {
  id: '31',
  destinationName: '12 Phạm Văn Thuận, Biên Hoà',
  address: null,
  customerName: 'Điện máy Xanh',
  deadline: '2026-12-04T17:00:00+07:00',
  priority: 'URGENT',
  status: 'PARTIAL',
  packageCount: 12,
  tripId: 'TRIP-0041',
  note: null,
  expectedPackageCount: 14,
  droppedPackageCount: 2,
  packageIds: Array.from({ length: 12 }, (_, index) => String(index + 1)),
  createdAt: '2026-12-01T08:15:30+07:00',
}

test('kho mẫu: hạn, ưu tiên, địa chỉ, ghi chú, số kiện, chưa vào chuyến và danh sách kiện', async () => {
  await open('REQ-002')
  expect(await screen.findByLabelText(/^Hạn giao: 17:00 \d{2}\/\d{2}\/\d{4}$/)).toBeOnTheScreen()
  expect(screen.getByLabelText('Ưu tiên: Cao')).toBeOnTheScreen()
  expect(screen.getByLabelText('Trạng thái: Chờ xếp chuyến')).toBeOnTheScreen()
  expect(screen.getByLabelText('Ghi chú: Hàng gốm, giao trong giờ hành chính')).toBeOnTheScreen()
  expect(screen.getByLabelText('Số kiện: 2')).toBeOnTheScreen()
  expect(screen.getByLabelText('Chuyến: Chưa vào chuyến')).toBeOnTheScreen()
  expect(screen.queryByLabelText(/^Kho đã bỏ khỏi chuyến/)).toBeNull()
  const packages = await screen.findAllByRole('button', { name: /Đã nhập/ })
  expect(packages).toHaveLength(2)
  expect(screen.queryByRole('button', { name: 'Xem thêm kiện' })).toBeNull()
})

test('chạm kiện mở chi tiết kiện', async () => {
  await open('REQ-002')
  const [first] = await screen.findAllByRole('button', { name: /Đã nhập/ })
  if (first === undefined) throw new Error('thiếu kiện')
  await fireEvent.press(first)
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/company-packages/[packageId]',
    params: { packageId: expect.stringMatching(/^PK-/) as string },
  })
})

test('máy chủ: giao thiếu kèm số kiện kho đã bỏ, chạm chuyến mở Chi tiết chuyến, kiện đọc từng lô mười', async () => {
  jest.mocked(requirementsCapabilities).mockReturnValue({ statuses: ['PENDING'], tripLinks: true })
  jest.mocked(fetchRequirement).mockResolvedValue(SERVER)
  jest.mocked(fetchRequirementPackages).mockImplementation(async (ids) =>
    ids.map((id) => ({
      id,
      packageCode: `DMX-${id}`,
      name: null,
      lengthCm: 60,
      widthCm: 40,
      heightCm: 40,
      weightKg: 12,
      handlingClass: 'STANDARD',
      destination: '',
      status: 'ASSIGNED',
      flags: [],
      typeName: null,
      customerName: null,
      requirementId: '31',
    })),
  )
  await open('31')
  expect(await screen.findByLabelText('Trạng thái: Giao thiếu')).toBeOnTheScreen()
  expect(screen.getByLabelText('Kho đã bỏ khỏi chuyến: 2')).toBeOnTheScreen()
  expect(screen.getByLabelText('Số kiện dự kiến: 14')).toBeOnTheScreen()
  expect(screen.queryByLabelText(/^Địa chỉ/)).toBeNull()
  expect(screen.queryByLabelText(/^Ghi chú/)).toBeNull()
  await fireEvent.press(screen.getByRole('button', { name: 'Mở chuyến TRIP-0041' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/trip-detail/[tripId]', params: { tripId: 'TRIP-0041' } })

  expect(await screen.findAllByRole('button', { name: /^DMX-/ })).toHaveLength(10)
  await fireEvent.press(screen.getByRole('button', { name: 'Xem thêm kiện' }))
  expect(await screen.findByRole('button', { name: /^DMX-12, / })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Xem thêm kiện' })).toBeNull()
})

test('chuyến đọc nguồn khác thì mã chuyến là chữ, không có nút mở', async () => {
  jest.mocked(requirementsCapabilities).mockReturnValue({ statuses: ['PENDING'], tripLinks: false })
  jest.mocked(fetchRequirement).mockResolvedValue({ ...SERVER, packageIds: [], packageCount: 0 })
  await open('31')
  expect(await screen.findByLabelText('Chuyến: TRIP-0041')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: /^Mở chuyến/ })).toBeNull()
  expect(screen.getByText('Yêu cầu chưa có kiện nào.')).toBeOnTheScreen()
})

test('không tìm thấy thì nói rõ, có nút thử lại', async () => {
  jest.mocked(fetchRequirement).mockImplementation(jest.requireActual<typeof import('./requirements-api')>('./requirements-api').fetchRequirement)
  await open('REQ-404')
  expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeOnTheScreen()
})
