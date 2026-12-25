import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetReadNotifications } from '@/features/bell/notification-read'
import { resetNativeMocks } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen, type OfficeRenderOptions } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { TRIP_CODE, tripServer, type TripServer, type TripServerState } from '@/test/trip-server'

import { TripDetailScreen } from '../TripDetailScreen'

/*
 * Khối thứ tự điểm giao khi máy chủ từ chối, mạng hỏng hay người xem không có quyền: bản đang sắp không mất, màn không báo thành công
 * giả, và bấm lại được.
 */

let mockServer: TripServer | undefined

jest.mock('@/data/config', () => {
  const actual = jest.requireActual<typeof import('@/data/config')>('@/data/config')
  return { ...actual, dataConfig: { ...actual.dataConfig, sources: { ...actual.dataConfig.sources, trips: 'http' } } }
})

jest.mock('@/data/http', () => {
  const actual = jest.requireActual<typeof import('@/data/http')>('@/data/http')
  return {
    ...actual,
    api: () => {
      if (mockServer === undefined) throw new Error('chưa dựng máy chủ giả')
      return mockServer.client
    },
  }
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(async () => {
  resetMockDb()
  resetNativeMocks()
  resetReadNotifications()
  await clearStored()
})

async function open(patch: Partial<TripServerState> = {}, options: OfficeRenderOptions = {}): Promise<TripServer> {
  const server = tripServer(patch)
  mockServer = server
  await renderOfficeScreen(<TripDetailScreen tripId={TRIP_CODE} />, options)
  await screen.findByRole('header', { name: /iểm giao$/ })
  return server
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const noButton = (name: string | RegExp) => expect(screen.queryByRole('button', { name })).toBeNull()
const shownStops = () => screen.getAllByLabelText(/^Điểm \d+ \/ \d+: /).map((row) => String(row.props.accessibilityLabel).split(',')[0])
const TIMEOUT = 'Máy chủ phản hồi quá lâu. Thử lại sau.'
const SWAPPED = ['Điểm 1 / 3: Kho Dĩ An', 'Điểm 2 / 3: Siêu thị Thủ Đức', 'Điểm 3 / 3: Cửa hàng Biên Hoà']

describe('máy chủ từ chối', () => {
  test('điểm giao vừa đổi (STOP_ORDER_INVALID): nói rõ, đọc lại chuyến, giữ thứ tự đang sắp và gộp điểm mới', async () => {
    const server = await open({ nextConfirm: { status: 400, code: 'STOP_ORDER_INVALID' } })
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    server.state.order = [101, 102, 103, 104]
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/^Danh sách điểm giao của chuyến vừa thay đổi/)).toBeOnTheScreen()
    await waitFor(() =>
      expect(shownStops()).toEqual(['Điểm 1 / 4: Kho Dĩ An', 'Điểm 2 / 4: Siêu thị Thủ Đức', 'Điểm 3 / 4: Cửa hàng Biên Hoà', 'Điểm 4 / 4: Chợ Tân An']),
    )
    expect(screen.queryByText(/Đã chốt thứ tự/)).toBeNull()

    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 4 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed().at(-1)).toEqual([102, 101, 103, 104])
  })

  test('chuyến vừa sang kho (TRIP_NOT_EDITABLE): nói vì sao, bỏ bản đang sắp, không còn nút nào đổi thứ tự', async () => {
    const server = await open()
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    server.state.status = 'LOADING'
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText('Chuyến đã sang pha vận hành, không sửa được nữa.')).toBeOnTheScreen()
    await waitFor(() => noButton('Chốt thứ tự'))
    noButton(/lên trước$/)
    noButton('Tối ưu tuyến')
    expect(shownStops()[0]).toBe('Điểm 1 / 3: Siêu thị Thủ Đức')
    expect(server.state.order).toEqual([101, 102, 103])
  })
})

describe('mạng hỏng', () => {
  test('hết giờ chờ mà lệnh chưa tới nơi: giữ bản đang sắp, bấm lại thì gửi đúng thứ tự đó', async () => {
    const server = await open({ nextConfirm: 'lost' })
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(TIMEOUT)).toBeOnTheScreen()
    expect(screen.queryByText(/Đã chốt thứ tự/)).toBeNull()
    expect(shownStops()).toEqual(SWAPPED)
    expect(server.state).toMatchObject({ status: 'DRAFT', order: [101, 102, 103] })

    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[102, 101, 103], [102, 101, 103]])
    expect(screen.queryByText(TIMEOUT)).toBeNull()
  })

  test('câu trả lời không về nhưng máy chủ đã lưu: đọc lại chuyến và báo đã chốt, không báo lỗi', async () => {
    const server = await open({ nextConfirm: 'replyLost' })
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(screen.queryByText(TIMEOUT)).toBeNull()
    expect(shownStops()).toEqual(SWAPPED)
    expect(server.state).toMatchObject({ status: 'PLANNED', order: [102, 101, 103] })
    noButton('Chốt thứ tự')
  })

  test('dịch vụ bản đồ hỏng: vẫn chốt được thứ tự, nói vì sao chưa có giờ đến', async () => {
    const server = await open({ maps: 'down' })
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.state.status).toBe('PLANNED')
    expect(await screen.findByText('Đã chốt thứ tự nhưng chưa tính được giờ đến. Lát nữa bấm "Tính lại giờ đến".')).toBeOnTheScreen()
    expect(screen.getByText('Thứ tự giao đã lưu nên vẫn tối ưu xếp hàng được.')).toBeOnTheScreen()
    expect(screen.queryByText(TIMEOUT)).toBeNull()
  })
})

describe('phương án xếp hàng lỗi thời dù thứ tự không đổi', () => {
  const STALE = /Phương án xếp hàng cũ đã lỗi thời/

  test('chuyến về Nháp, xe hay hàng đã khác: chốt lại đúng thứ tự cũ vẫn nói phải xếp hàng lại', async () => {
    const server = await open({ loadPlansStale: [false], cargoChanged: true })
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(STALE)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[101, 102, 103]])
  })

  test('tính lại giờ đến cũng nói, vì đó là cùng một lệnh', async () => {
    const server = await open({ status: 'PLANNED', loadPlansStale: [false], cargoChanged: true })
    await fireEvent.press(await screen.findByRole('button', { name: 'Tính lại giờ đến' }))
    expect(await screen.findByText(/^Đã tính lại giờ đến dự kiến\. Phương án xếp hàng cũ đã lỗi thời/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[101, 102, 103]])
  })

  test('đúng xe, đúng hàng: chốt lại cùng thứ tự không nói gì về phương án xếp hàng', async () => {
    await open({ loadPlansStale: [false] })
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText('Đã chốt thứ tự 3 điểm giao')).toBeOnTheScreen()
    expect(screen.queryByText(STALE)).toBeNull()
  })
})

describe('chỉ xem', () => {
  test('quản lý công ty thấy thứ tự và trạng thái chốt, không có nút đổi', async () => {
    await open({}, { email: MANAGER_EMAIL })
    expect(screen.getByText('Điều phối viên chưa chốt thứ tự giao của chuyến này.')).toBeOnTheScreen()
    expect(shownStops()).toHaveLength(3)
    noButton('Chốt thứ tự')
    noButton('Tối ưu tuyến')
    noButton(/lên trước$/)
  })

  test('quản lý công ty mở chuyến đã chốt mà chưa có tuyến: có lý do, không có lời mời bấm nút họ không có', async () => {
    await open({ status: 'PLANNED', withoutCoordinates: [102] }, { email: MANAGER_EMAIL })
    expect(await screen.findByText('Chưa có quãng đường và giờ đến dự kiến')).toBeOnTheScreen()
    expect(screen.getByText('Điểm chưa có toạ độ: Kho Dĩ An.')).toBeOnTheScreen()
    noButton('Tính lại giờ đến')
    expect(screen.queryByText(/Tính lại giờ đến/)).toBeNull()
  })
})
