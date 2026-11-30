import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { FleetListScreen } from './FleetListScreen'

/* Danh sách xe của quản lý công ty trên seed của Long Bình. */

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const open = () => renderOfficeScreen(<FleetListScreen />, { email: MANAGER_EMAIL })
const names = () => screen.queryAllByRole('button', { name: / · \d{2}[A-Z]-|^Truck 6m/ }).map((card) => String(card.props.accessibilityLabel).split(', ')[0])

test('mỗi xe đọc đủ trạng thái, loại, tải trọng, mã chuyến đang dùng; chạm mở thông số', async () => {
  await open()
  const card = await screen.findByRole('button', {
    name: 'Isuzu NQR 550 · 51C-284.19, Đang phục vụ chuyến, Xe tải 5,5 tấn thùng 5,7 m, Tải trọng 5.500 kg, Chuyến TRIP-010',
  })
  await fireEvent.press(card)
  expect(router.push).toHaveBeenCalledWith({ pathname: '/fleet/[vehicleId]', params: { vehicleId: 'VEHICLE-003' } })
})

test('xe bảo dưỡng đọc ngày bắt đầu và ghi chú', async () => {
  await open()
  expect(
    await screen.findByRole('button', { name: /^Hyundai Mighty EX8 · 50H-118\.29, Bảo dưỡng, .*Bảo dưỡng từ \d{2}\/\d{2}\/\d{4} · Thay má phanh và bảo dưỡng định kỳ 20\.000 km$/ }),
  ).toBeOnTheScreen()
})

test('chỉ xem: không có nút thêm, sửa, bảo dưỡng', async () => {
  await open()
  await screen.findByRole('button', { name: /^Isuzu NQR 550/ })
  for (const name of [/^thêm/i, /^sửa/i, /bật bảo dưỡng/i, /xoá xe/i]) expect(screen.queryByRole('button', { name })).toBeNull()
})

test('lọc bốn trạng thái; không có xe ngừng sử dụng thì nói không khớp', async () => {
  await open()
  await screen.findByRole('button', { name: /^Isuzu NQR 550/ })
  await fireEvent.press(screen.getByRole('tab', { name: 'Bảo dưỡng' }))
  await waitFor(() => expect(names()).toEqual(['Hyundai Mighty EX8 · 50H-118.29']))
  await fireEvent.press(screen.getByRole('tab', { name: 'Ngừng sử dụng' }))
  expect(await screen.findByText('Không có kết quả khớp bộ lọc')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Xoá lọc' }))
  await waitFor(() => expect(names()).toHaveLength(8))
})

test('lọc theo loại xe và tìm theo biển số', async () => {
  await open()
  await screen.findByRole('button', { name: /^Isuzu NQR 550/ })
  await fireEvent.press(await screen.findByRole('tab', { name: 'Xe tải đông lạnh 6 tấn thùng 6 m' }))
  await waitFor(() => expect(names()).toEqual(['Hino FC9J đông lạnh · 51C-190.07']))
  await fireEvent.press(screen.getByRole('tab', { name: 'Mọi loại xe' }))
  await fireEvent.changeText(screen.getByLabelText('Tìm xe'), '51d-622')
  await waitFor(() => expect(names()).toEqual(['Isuzu FVR 900 · 51D-622.14']))
})
