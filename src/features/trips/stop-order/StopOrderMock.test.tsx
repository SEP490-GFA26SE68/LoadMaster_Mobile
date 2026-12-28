import { act, configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { resetReadNotifications } from '@/features/bell/notification-read'
import { isStale, SEED_PASSWORD, tripStatus } from '@/lib/mock-db'
import { twoCartonTrip } from '@/test/mock-db-samples'
import { resetNativeMocks } from '@/test/native-mocks'
import { DISPATCHER_EMAIL, MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { TripDetailScreen } from '../TripDetailScreen'

/* Khối thứ tự điểm giao trên kho mẫu: màn ghi đúng vào kho, và chỉ hỏi khi việc đổi thứ tự làm mất phương án xếp hàng còn hiệu lực. */

const MAIN_TRIP = 'TRIP-2026-0914'

configure({ asyncUtilTimeout: 5000 })

beforeEach(async () => {
  resetMockDb()
  resetNativeMocks()
  resetReadNotifications()
  await clearStored()
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const savedStops = async (tripId: string) => (await getMockDb().getTrip(tripId)).stops.map((stop) => stop.name)
const allStale = async (tripId: string) => {
  const trip = await getMockDb().getTrip(tripId)
  return (await getMockDb().listRevisions(tripId)).every((revision) => isStale(revision, trip))
}

async function open(tripId: string, email = DISPATCHER_EMAIL) {
  await renderOfficeScreen(<TripDetailScreen tripId={tripId} />, { email })
  await screen.findByRole('header', { name: /iểm giao$/ })
}

test('chuyến nháp chưa có toạ độ: tự sắp 3, 1, 2 rồi chốt thì kho lưu đúng thứ tự đó và chuyến đã lập kế hoạch', async () => {
  await getMockDb().authenticate(DISPATCHER_EMAIL, SEED_PASSWORD)
  const { id } = await getMockDb().createTrip(twoCartonTrip())
  await open(id)
  await fireEvent.press(button('Đưa Siêu thị Co.opmart Biên Hoà lên trước'))
  await fireEvent.press(button('Đưa Siêu thị Co.opmart Biên Hoà lên trước'))
  // Kho mẫu đọc xong phương án xếp hàng rồi mới bấm: chưa đọc xong thì màn hỏi trước
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)))
  await fireEvent.press(button('Chốt thứ tự'))
  expect(await screen.findByText(/^Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
  expect(await savedStops(id)).toEqual(['Siêu thị Co.opmart Biên Hoà', 'Cửa hàng Bách Hoá Xanh Thủ Đức', 'Kho Bách Hoá Xanh Dĩ An'])
  expect(tripStatus(await getMockDb().getTrip(id))).toBe('PLANNED')
  // Không tuyến: nói chưa có, không vẽ số nào thay
  expect(screen.getByText('Chưa có quãng đường và giờ đến dự kiến')).toBeOnTheScreen()
  expect(screen.queryByText(/Dự kiến đến/)).toBeNull()
})

test('chuyến đang có phương án xếp hàng: dời một điểm thì hỏi đúng một lần; giữ lại thì kho không đổi, chốt thì phương án lỗi thời', async () => {
  await open(MAIN_TRIP)
  const before = await savedStops(MAIN_TRIP)
  await fireEvent.press(button(`Đưa ${before[1]} lên trước`))
  await fireEvent.press(button('Chốt thứ tự'))
  expect(await screen.findByText('Đổi thứ tự điểm giao?')).toBeOnTheScreen()
  await fireEvent.press(button('Giữ thứ tự đang có'))
  await waitFor(() => expect(screen.queryByText('Đổi thứ tự điểm giao?')).toBeNull())
  expect(await savedStops(MAIN_TRIP)).toEqual(before)

  await fireEvent.press(button('Chốt thứ tự'))
  await fireEvent.press(await screen.findByRole('button', { name: 'Chốt thứ tự mới' }))
  expect(await screen.findByText(/^Đã chốt thứ tự 4 điểm giao.*Phương án xếp hàng cũ đã lỗi thời/)).toBeOnTheScreen()
  expect(await savedStops(MAIN_TRIP)).toEqual([before[1], before[0], before[2], before[3]])
  expect(await allStale(MAIN_TRIP)).toBe(true)
})

test('kho mẫu áp tuyến ngay nên tối ưu tuyến hỏi trước khi phương án xếp hàng còn hiệu lực', async () => {
  await open(MAIN_TRIP)
  await fireEvent.press(button('Tối ưu tuyến'))
  expect(await screen.findByText('Tối ưu tuyến có thể đổi thứ tự giao')).toBeOnTheScreen()
  await fireEvent.press(button('Vẫn tối ưu tuyến'))
  expect(await screen.findByText(/^Đã tối ưu tuyến/)).toBeOnTheScreen()
})

test('quản lý công ty chỉ xem: không nút dời, không nút chốt hay tối ưu', async () => {
  await open(MAIN_TRIP, MANAGER_EMAIL)
  expect(screen.queryByRole('button', { name: /lên trước$|ra sau$|Chốt thứ tự|Tối ưu tuyến|Tính lại giờ đến/ })).toBeNull()
})
