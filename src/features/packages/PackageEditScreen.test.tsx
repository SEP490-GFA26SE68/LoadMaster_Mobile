import { configure, fireEvent, screen, waitFor, within } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored } from '@/test/render'
import { renderWarehouseScreen } from '@/test/warehouse-flow'

import { fetchPackage, packagesCapabilities, updatePackage } from './packages-api'
import { PackageEditScreen } from './PackageEditScreen'
import type { PackageDetail } from './packages-model'

/* Sửa kiện: kho mẫu đi thật; phần riêng của máy chủ thay bằng bản giả. */

jest.mock('./packages-api', () => {
  const actual = jest.requireActual<typeof import('./packages-api')>('./packages-api')
  return {
    ...actual,
    packagesCapabilities: jest.fn(actual.packagesCapabilities),
    fetchPackage: jest.fn(actual.fetchPackage),
    updatePackage: jest.fn(actual.updatePackage),
  }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const show = (id: string) => renderWarehouseScreen(<PackageEditScreen packageId={id} />)
const save = () => fireEvent.press(screen.getByRole('button', { name: 'Lưu thay đổi' }))

test('mở với dữ liệu đang lưu; lưu xong thì về chi tiết kiện', async () => {
  await show('PK-0088')
  expect(await screen.findByRole('header', { name: 'Sửa kiện PT-QNH-2609-05' })).toBeOnTheScreen()
  expect(screen.getByLabelText('Mã kiện')).toHaveDisplayValue('PT-QNH-2609-05')
  expect(screen.queryByLabelText('Số kiện')).toBeNull()
  await fireEvent.changeText(screen.getByLabelText('Điểm đến'), 'Kho Sóng Thần')
  await save()
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1))
  expect((await getMockDb().listPackages()).find((pkg) => pkg.id === 'PK-0088')?.destination).toBe('Kho Sóng Thần')
})

test('kiện đã vào chuyến thì nói vì sao không sửa được, không có form', async () => {
  const assigned = (await getMockDb().listPackages()).find((pkg) => pkg.status === 'ASSIGNED' && pkg.id.startsWith('PK-T'))
  await show(assigned?.id ?? '')
  expect(await screen.findByText(/^Kiện đang ở trạng thái “.+” nên không sửa được\.$/)).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Lưu thay đổi' })).toBeNull()
  expect(screen.queryByLabelText('Mã kiện')).toBeNull()
})

test('không đọc được kiện thì có nút thử lại', async () => {
  jest.mocked(fetchPackage).mockRejectedValueOnce(new ApiError('NOT_FOUND', { status: 404 }))
  await show('PK-0088')
  await fireEvent.press(await screen.findByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByLabelText('Mã kiện')).toBeOnTheScreen()
})

test('kho từ chối thì nói lý do và giữ chữ đang nhập', async () => {
  jest.mocked(updatePackage).mockRejectedValueOnce(new ApiError('UNAUTHORIZED', { status: 403 }))
  await show('PK-0088')
  await fireEvent.changeText(await screen.findByLabelText('Điểm đến'), 'Kho mới')
  await save()
  expect(await screen.findByText('Bạn không có quyền làm việc này.')).toBeOnTheScreen()
  expect(screen.getByLabelText('Điểm đến')).toHaveDisplayValue('Kho mới')
  expect(router.back).not.toHaveBeenCalled()
})

test('máy chủ: kiện có loại thì không có ô kích thước; chỉ gửi luật vừa đổi', async () => {
  const detail: PackageDetail = {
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
    customerName: null,
    requirementId: '31',
    typeId: null,
    rules: { uprightOnly: true, stackable: null, fragilityLevel: 4, maxTopLoadKg: 20 },
    qrToken: null,
    barcode: null,
    note: null,
  }
  jest.mocked(packagesCapabilities).mockReturnValue({
    statuses: ['IMPORTED'],
    flags: [],
    tripLinks: false,
    requirementLinks: true,
    requiresRequirement: true,
    cargoNotes: true,
    labels: true,
    editableStatuses: ['IMPORTED', 'ASSIGNED'],
  })
  jest.mocked(fetchPackage).mockResolvedValueOnce(detail)
  jest.mocked(updatePackage).mockResolvedValueOnce(detail)
  await show('7001')
  expect(await screen.findByLabelText('Tên hàng')).toHaveDisplayValue('Tủ lạnh 180L')
  expect(within(screen.getByLabelText('Luôn giữ thẳng đứng')).getByRole('radio', { name: 'Có' })).toBeChecked()
  expect(screen.getByRole('switch', { name: 'Hàng dễ vỡ' })).toBeChecked()
  expect(screen.queryByRole('button', { name: /^Yêu cầu giao/ })).toBeNull()
  await fireEvent.changeText(screen.getByLabelText('Tải trên tối đa (kg)'), '')
  await save()
  await waitFor(() => expect(updatePackage).toHaveBeenCalledTimes(1))
  expect(jest.mocked(updatePackage).mock.calls[0]?.[1]).toMatchObject({ clearFields: ['maxTopLoadKg'], rules: { maxTopLoadKg: null, uprightOnly: true } })
  expect(jest.mocked(updatePackage).mock.calls[0]?.[1].rules).not.toHaveProperty('fragile')
  jest.mocked(updatePackage).mockClear()
  await fireEvent.changeText(screen.getByLabelText('Tải trên tối đa (kg)'), '25')
  await save()
  await waitFor(() => expect(updatePackage).toHaveBeenCalledTimes(1))
  expect(jest.mocked(updatePackage).mock.calls[0]).toMatchObject(['7001', { name: 'Tủ lạnh 180L', rules: { maxTopLoadKg: 25, uprightOnly: true } }])
})
