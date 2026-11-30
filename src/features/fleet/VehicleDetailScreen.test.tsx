import { configure, fireEvent, screen } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { fetchVehicle, fleetCapabilities } from './fleet-api'
import type { VehicleDetail } from './fleet-model'
import { VehicleDetailScreen } from './VehicleDetailScreen'

/* Chi tiết một xe: kho mẫu đi thật; phần riêng của máy chủ thay bằng bản giả. */

jest.mock('./fleet-api', () => {
  const actual = jest.requireActual<typeof import('./fleet-api')>('./fleet-api')
  return { ...actual, fleetCapabilities: jest.fn(actual.fleetCapabilities), fetchVehicle: jest.fn(actual.fetchVehicle) }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const open = (id: string) => renderOfficeScreen(<VehicleDetailScreen vehicleId={id} />, { email: MANAGER_EMAIL })

const BARE: VehicleDetail = {
  id: '12',
  name: 'Van 500 kg',
  status: 'in_use',
  typeName: null,
  payloadKg: null,
  tripId: 'TRIP-0041',
  maintenance: null,
  facts: {
    lengthCm: 200,
    widthCm: 130,
    heightCm: 120,
    door: null,
    clearanceCm: null,
    axleCount: null,
    frontLimitKg: null,
    rearLimitKg: null,
    obstacles: [],
    bodyStyle: 'VAN_MID',
  },
}

test('kho mẫu: trạng thái, chuyến, lòng thùng, cửa, tải trọng, trục và giới hạn, vật cản đếm theo loại', async () => {
  await open('VEHICLE-003')
  expect(await screen.findByRole('header', { name: 'Isuzu NQR 550 · 51C-284.19' })).toBeOnTheScreen()
  for (const label of [
    'Trạng thái: Đang phục vụ chuyến',
    'Loại xe: Xe tải 5,5 tấn thùng 5,7 m',
    'Chuyến đang dùng xe: TRIP-010',
    'Lòng thùng: 570 × 210 × 215 cm',
    'Thể tích: 25,7 m³',
    'Cửa sau: 200 × 205 cm',
    'Tải trọng: 5.500 kg',
    'Số trục: 2',
    'Giới hạn trục trước: 3.600 kg',
    'Giới hạn trục sau: 6.600 kg',
    'Hốc bánh xe: 2',
  ])
    expect(screen.getByLabelText(label)).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Mở chuyến TRIP-010' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/trip-detail/[tripId]', params: { tripId: 'TRIP-010' } })
})

test('xe bảo dưỡng: mốc bắt đầu và ghi chú, không có chuyến', async () => {
  await open('VEHICLE-008')
  expect(await screen.findByLabelText(/^Bảo dưỡng từ: 09:15 \d{2}\/\d{2}\/\d{4}$/)).toBeOnTheScreen()
  expect(screen.getByLabelText('Ghi chú bảo dưỡng: Thay má phanh và bảo dưỡng định kỳ 20.000 km')).toBeOnTheScreen()
  expect(screen.queryByLabelText(/^Chuyến đang dùng xe/)).toBeNull()
})

test('số không khai thì không có dòng; chuyến đọc nguồn khác thì không có nút mở', async () => {
  jest.mocked(fleetCapabilities).mockReturnValueOnce({ tripLinks: false }).mockReturnValue({ tripLinks: false })
  jest.mocked(fetchVehicle).mockResolvedValue(BARE)
  await open('12')
  expect(await screen.findByLabelText('Kiểu thân xe: Van cỡ trung')).toBeOnTheScreen()
  expect(screen.getByLabelText('Chuyến đang dùng xe: TRIP-0041')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: /^Mở chuyến/ })).toBeNull()
  for (const label of [/^Loại xe/, /^Cửa sau/, /^Khoảng hở/, /^Tải trọng/, /^Số trục/, /^Giới hạn trục/]) expect(screen.queryByLabelText(label)).toBeNull()
  expect(screen.queryByText('Vật cản trong thùng')).toBeNull()
})

test('không tìm thấy thì nói rõ, có nút thử lại', async () => {
  jest.mocked(fetchVehicle).mockImplementation(jest.requireActual<typeof import('./fleet-api')>('./fleet-api').fetchVehicle)
  await open('VEHICLE-404')
  expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeOnTheScreen()
})
