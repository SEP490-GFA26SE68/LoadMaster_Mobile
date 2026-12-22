import { configure, fireEvent, screen } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

import { fetchLabels, fetchPackage, fetchPackageHistory, packagesCapabilities } from './packages-api'
import { PackageDetailScreen } from './PackageDetailScreen'
import type { PackageDetail, PackagesCapabilities } from './packages-model'

/* Chi tiết một kiện: kho mẫu đi thật; phần riêng của máy chủ thay bằng bản giả. */

jest.mock('./packages-api', () => {
  const actual = jest.requireActual<typeof import('./packages-api')>('./packages-api')
  return {
    ...actual,
    packagesCapabilities: jest.fn(actual.packagesCapabilities),
    fetchPackage: jest.fn(actual.fetchPackage),
    fetchPackageHistory: jest.fn(actual.fetchPackageHistory),
    fetchLabels: jest.fn(),
  }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  // `clearMocks` giữ bản giả của test trước
  jest.mocked(packagesCapabilities).mockImplementation(jest.requireActual<typeof import('./packages-api')>('./packages-api').packagesCapabilities)
  jest.mocked(router.canGoBack).mockReturnValue(true)
})

const open = (id: string, email = MANAGER_EMAIL) => renderOfficeScreen(<PackageDetailScreen packageId={id} />, { email })

const SERVER: PackageDetail = {
  id: '7001',
  packageCode: 'DMX-01',
  name: 'Tủ lạnh 180L',
  lengthCm: 60,
  widthCm: 55,
  heightCm: 120,
  weightKg: 62.5,
  handlingClass: 'FRAGILE',
  destination: 'KCN Amata, Biên Hoà',
  status: 'ASSIGNED',
  flags: [],
  typeName: 'Thùng lớn',
  customerName: 'Điện máy Xanh',
  requirementId: '31',
  typeId: '5',
  rules: { uprightOnly: true, stackable: false, fragilityLevel: null, maxTopLoadKg: null },
  qrToken: '0f8fad5b-d9cb-469f-a165-70867728950e',
  barcode: '8938505970017',
  note: 'Để đứng',
}

const SERVER_CAPABILITIES: PackagesCapabilities = {
  statuses: ['IMPORTED'],
  flags: [],
  tripLinks: false,
  requirementLinks: true,
  requiresRequirement: true,
  cargoNotes: true,
  labels: true,
  editableStatuses: ['IMPORTED', 'ASSIGNED'],
}

function fromServer() {
  jest.mocked(packagesCapabilities).mockReturnValue({ ...SERVER_CAPABILITIES })
  jest.mocked(fetchPackage).mockResolvedValueOnce(SERVER)
}

async function idOf(code: string) {
  const pkg = (await getMockDb().listPackages()).find((item) => item.packageCode === code)
  return pkg?.id ?? ''
}

test('kho mẫu: mã, kích thước, khối lượng, loại hàng, điểm đến, chưa vào chuyến, lịch sử', async () => {
  await open('PK-0088')
  expect(await screen.findByRole('header', { name: 'Kiện PT-QNH-2609-05' })).toBeOnTheScreen()
  expect(screen.getByLabelText('Mã của kho kiện: PK-0088')).toBeOnTheScreen()
  expect(screen.getByLabelText('Kích thước (D × R × C): 70 × 50 × 45 cm')).toBeOnTheScreen()
  expect(screen.getByLabelText('Khối lượng: 26 kg')).toBeOnTheScreen()
  expect(screen.getByLabelText('Loại hàng: Thường')).toBeOnTheScreen()
  expect(screen.getByLabelText('Chuyến: Chưa vào chuyến nào')).toBeOnTheScreen()
  expect(screen.getByLabelText('Yêu cầu giao: Chưa thuộc yêu cầu nào')).toBeOnTheScreen()
  expect(await screen.findByLabelText(/^Vào kho kiện — nhập file\. \d{2}:\d{2} \d{2}\/\d{2}\/\d{4} · /)).toBeOnTheScreen()
})

test('kiện mang cờ: nói chưa đưa vào yêu cầu hay chuyến được, lịch sử có lần gắn cờ, không có nút gỡ', async () => {
  await open(await idOf('AM-BHA-2609-05'))
  expect(await screen.findByText('Kiện mang cờ chưa đưa vào yêu cầu giao hay chuyến được.')).toBeOnTheScreen()
  expect(await screen.findByLabelText(/^Gắn cờ Hư hỏng\. /)).toBeOnTheScreen()
  for (const name of [/gỡ/i, /sửa/i, /xoá/i, /in nhãn/i, /tìm thấy/i]) expect(screen.queryByRole('button', { name })).toBeNull()
})

test('kiện trong yêu cầu giao mở được yêu cầu đó', async () => {
  const held = (await getMockDb().listPackages()).find((pkg) => pkg.requirementId === 'REQ-002')
  await open(held?.id ?? '')
  await fireEvent.press(await screen.findByRole('button', { name: 'Mở yêu cầu REQ-002' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/company-requirements/[requirementId]', params: { requirementId: 'REQ-002' } })
})

test('kiện trong chuyến: mã chuyến, điểm giao, nút mở chuyến', async () => {
  const assigned = (await getMockDb().listPackages()).find((pkg) => pkg.tripId === 'TRIP-2026-0914')
  await open(assigned?.id ?? '')
  expect(await screen.findByLabelText(/^Chuyến: TRIP-2026-0914, /)).toBeOnTheScreen()
  expect(screen.getByLabelText(/^Điểm giao: Điểm \d · /)).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Mở chuyến TRIP-2026-0914' }))
  expect(router.push).toHaveBeenCalledTimes(1)
})

test('máy chủ: thêm tên hàng, loại kiện, khách, mã vạch, ghi chú; không trả chuyến thì không có dòng chuyến', async () => {
  fromServer()
  jest.mocked(fetchPackageHistory).mockResolvedValueOnce([
    { id: '3', at: '2026-11-29T02:15:30.000Z', actorName: 'Lê Văn Kho', kind: 'action', action: 'STAGING_SHORTAGE_REPORTED', details: [] },
    {
      id: '2',
      at: '2026-11-28T02:15:30.000Z',
      actorName: 'Trần Điều Phối',
      kind: 'action',
      action: 'STAGING_SHORTAGE_RESOLVED',
      details: [{ kind: 'decision', value: 'DROP' }],
    },
    { id: '1', at: '2026-11-27T02:15:30.000Z', actorName: null, kind: 'action', action: null, details: [] },
  ])
  await open('7001')
  expect(await screen.findByLabelText('Tên hàng: Tủ lạnh 180L')).toBeOnTheScreen()
  expect(screen.getByLabelText('Loại kiện: Thùng lớn')).toBeOnTheScreen()
  expect(screen.getByLabelText('Khách hàng: Điện máy Xanh')).toBeOnTheScreen()
  expect(screen.getByLabelText('Mã vạch: 8938505970017')).toBeOnTheScreen()
  expect(screen.getByLabelText('Ghi chú: Để đứng')).toBeOnTheScreen()
  expect(screen.queryByLabelText(/^Chuyến: /)).toBeNull()
  expect(await screen.findByLabelText('Kho báo thiếu kiện khi soạn hàng. 09:15 29/11/2026 · Lê Văn Kho')).toBeOnTheScreen()
  expect(
    screen.getByLabelText('Điều phối quyết định kiện kho báo thiếu. Bỏ kiện khỏi chuyến — chuyến chờ lập lại phương án. 09:15 28/11/2026 · Trần Điều Phối'),
  ).toBeOnTheScreen()
  expect(screen.getByLabelText('Thay đổi khác trên kiện. 09:15 27/11/2026 · Hệ thống')).toBeOnTheScreen()
})

test('chưa có việc nào; lịch sử đọc lỗi thì thông tin kiện vẫn còn và thử lại được', async () => {
  fromServer()
  jest.mocked(fetchPackageHistory).mockRejectedValueOnce(new ApiError('NETWORK_ERROR')).mockResolvedValueOnce([])
  await open('7001')
  expect(await screen.findByLabelText('Tên hàng: Tủ lạnh 180L')).toBeOnTheScreen()
  expect(await screen.findByText('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByText('Chưa có việc nào được ghi với kiện này.')).toBeOnTheScreen()
})

test('kiện không có: báo lỗi kèm nút thử lại', async () => {
  await open('PK-9999')
  expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeOnTheScreen()
})

test('nhân viên kho: In nhãn của đúng kiện đó, Sửa kiện mở form sửa', async () => {
  fromServer()
  jest.mocked(fetchLabels).mockResolvedValueOnce(new Uint8Array([37, 80, 68, 70]))
  await open('7001', WAREHOUSE_EMAIL)
  await fireEvent.press(await screen.findByRole('button', { name: 'In nhãn' }))
  expect(await screen.findByText('Tệp nhan-DMX-01.pdf, mỗi kiện một nhãn kèm mã QR.')).toBeOnTheScreen()
  expect(fetchLabels).toHaveBeenCalledWith(['7001'])
  await fireEvent.press(screen.getByRole('button', { name: 'Đóng' }))
  await fireEvent.press(screen.getByRole('button', { name: 'Sửa kiện' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/company-packages/edit/[packageId]', params: { packageId: '7001' } })
})

test('nhân viên kho: kiện đã lên xe không có Sửa, còn In nhãn', async () => {
  jest.mocked(packagesCapabilities).mockReturnValue({ ...SERVER_CAPABILITIES })
  jest.mocked(fetchPackage).mockResolvedValueOnce({ ...SERVER, status: 'LOADED' })
  await open('7001', WAREHOUSE_EMAIL)
  expect(await screen.findByRole('button', { name: 'In nhãn' })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Sửa kiện' })).toBeNull()
})

test('nhân viên kho, kho mẫu: sửa được kiện Đã nhập, không in nhãn', async () => {
  await open('PK-0088', WAREHOUSE_EMAIL)
  expect(await screen.findByRole('button', { name: 'Sửa kiện' })).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'In nhãn' })).toBeNull()
})

test('nhân viên kho không có nút mở yêu cầu giao hay chuyến: màn đó không phải của kho', async () => {
  const packages = await getMockDb().listPackages()
  const first = await open(packages.find((pkg) => pkg.requirementId === 'REQ-002')?.id ?? '', WAREHOUSE_EMAIL)
  expect(await screen.findByText('REQ-002')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: /^Mở /i })).toBeNull()
  await first.unmount()

  await open(packages.find((pkg) => pkg.tripId === 'TRIP-2026-0914')?.id ?? '', WAREHOUSE_EMAIL)
  expect(await screen.findByLabelText(/^Chuyến: TRIP-2026-0914, /)).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: /^Mở /i })).toBeNull()
})

test('không có màn trước thì nhân viên kho về tab Kho kiện, quản lý về danh sách kho kiện', async () => {
  jest.mocked(router.canGoBack).mockReturnValue(false)
  const first = await open('PK-0088', WAREHOUSE_EMAIL)
  await screen.findByRole('button', { name: 'Sửa kiện' })
  await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }))
  expect(router.replace).toHaveBeenLastCalledWith('/packages')
  await first.unmount()

  await open('PK-0088')
  await screen.findByLabelText('Mã của kho kiện: PK-0088')
  await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }))
  expect(router.replace).toHaveBeenLastCalledWith('/company-packages')
})
