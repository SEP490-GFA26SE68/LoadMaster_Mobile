import { act, configure, fireEvent, screen, waitFor, within } from '@testing-library/react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { resetMockDb } from '@/data/mock-db'
import { resetReadNotifications } from '@/features/bell/notification-read'
import { resetNativeMocks } from '@/test/native-mocks'
import { renderOfficeScreen, type OfficeRenderOptions } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { TRIP_CODE, tripServer, type TripServer, type TripServerState } from '@/test/trip-server'

import { TripDetailScreen } from '../TripDetailScreen'
import { useTripDetail } from '../useTripsQueries'
import { useStopOrder } from './useStopOrder'

/*
 * Khối thứ tự điểm giao ở Chi tiết chuyến, trên máy chủ giả: giữ thứ tự đã nhập hoặc tự sắp lại là đủ để chuyến thành Đã lập kế hoạch.
 * Tuyến và giờ đến có thì hiện, chưa có là chuyện bình thường.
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

/** Ngón tay chạm hai lần trong cùng một nhịp: cả hai lần đều gọi trước khi nút kịp mờ đi. */
function TapTwice() {
  const { data } = useTripDetail(TRIP_CODE)
  const order = useStopOrder(TRIP_CODE, data)
  if (data === undefined) return null
  const tapTwice = () => {
    order.submit()
    order.submit()
  }
  return (
    <>
      <AppText>{data.status}</AppText>
      <Button onPress={tapTwice}>Bấm hai lần</Button>
    </>
  )
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const noButton = (name: string | RegExp) => expect(screen.queryByRole('button', { name })).toBeNull()
/** Tên các điểm theo thứ tự đang hiện trên màn. */
const shownStops = () => screen.getAllByLabelText(/^Điểm \d+ \/ \d+: /).map((row) => String(row.props.accessibilityLabel).split(',')[0])

describe('giữ thứ tự đã nhập', () => {
  test('chuyến nháp không tối ưu tuyến vẫn chốt được: gửi mã số theo thứ tự đang có, chuyến thành Đã lập kế hoạch', async () => {
    const server = await open({ withoutCoordinates: [102] })
    expect(screen.getByText('Chưa chốt')).toBeOnTheScreen()
    for (const way of ['Giữ thứ tự đã nhập', 'Tự sắp lại', 'Tối ưu tuyến (tuỳ chọn)']) expect(screen.getByText(way)).toBeOnTheScreen()

    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[101, 102, 103]])
    expect(await screen.findByText('Đã chốt')).toBeOnTheScreen()
    expect(screen.getByText('Đã lập kế hoạch')).toBeOnTheScreen()
    noButton('Chốt thứ tự')
    // Máy chủ chưa tính được tuyến: nói vì sao, không vẽ 0 hay gạch
    expect(screen.getByText('Chưa có quãng đường và giờ đến dự kiến')).toBeOnTheScreen()
    expect(screen.getByText(/Điểm chưa có toạ độ: Kho Dĩ An\./)).toBeOnTheScreen()
    expect(screen.queryByText(/^0 km|^—$/)).toBeNull()
    expect(screen.queryByText(/Máy chủ gặp sự cố|Không kết nối được máy chủ|không tìm thấy/i)).toBeNull()
  })

  test('hai lần bấm liền nhau trước khi màn kịp vẽ lại chỉ gửi một lần', async () => {
    const server = tripServer()
    mockServer = server
    await renderOfficeScreen(<TapTwice />)
    await fireEvent.press(await screen.findByRole('button', { name: 'Bấm hai lần' }))
    expect(await screen.findByText('PLANNED')).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[101, 102, 103]])
  })

  test('chuyến đã chốt mà chưa có tuyến mở bình thường; bấm tính lại thì gửi đúng thứ tự đang lưu', async () => {
    const server = await open({ status: 'PLANNED', withoutCoordinates: [103] })
    expect(await screen.findByText('Chưa có quãng đường và giờ đến dự kiến')).toBeOnTheScreen()
    expect(screen.queryByText('Không tải được chuyến')).toBeNull()

    await fireEvent.press(button('Tính lại giờ đến'))
    expect(await screen.findByText(/Chưa tính được giờ đến\. Thứ tự giao vẫn giữ nguyên/)).toBeOnTheScreen()
    server.state.withoutCoordinates = []
    await fireEvent.press(button('Tính lại giờ đến'))
    expect(await screen.findByText('Đã tính lại giờ đến dự kiến')).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[101, 102, 103], [101, 102, 103]])
    expect(await screen.findByText(/48,6 km/)).toBeOnTheScreen()
    noButton('Tính lại giờ đến')
  })
})

describe('tự sắp lại', () => {
  test('sắp thành 3, 1, 2 bằng nút rồi chốt: gửi đúng thứ tự mã số, màn đánh số lại', async () => {
    const server = await open()
    await fireEvent.press(button('Đưa Cửa hàng Biên Hoà lên trước'))
    await fireEvent.press(button('Đưa Cửa hàng Biên Hoà lên trước'))
    expect(screen.getByText('Đã đưa Cửa hàng Biên Hoà tới điểm 1 trên 3. Thứ tự mới chưa lưu.')).toBeOnTheScreen()
    expect(screen.getByText('Chưa lưu')).toBeOnTheScreen()
    expect(button('Đưa Cửa hàng Biên Hoà lên trước')).toBeDisabled()
    expect(button('Đưa Kho Dĩ An ra sau')).toBeDisabled()
    expect(shownStops()).toEqual(['Điểm 1 / 3: Cửa hàng Biên Hoà', 'Điểm 2 / 3: Siêu thị Thủ Đức', 'Điểm 3 / 3: Kho Dĩ An'])
    expect(server.confirmed()).toEqual([])

    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[103, 101, 102]])
    expect(server.state).toMatchObject({ status: 'PLANNED', order: [103, 101, 102] })
    expect(shownStops()).toEqual(['Điểm 1 / 3: Cửa hàng Biên Hoà', 'Điểm 2 / 3: Siêu thị Thủ Đức', 'Điểm 3 / 3: Kho Dĩ An'])
  })

  test('đang sắp dở thì ẩn giờ đến của thứ tự cũ; trả về thứ tự cũ thì giờ đến hiện lại', async () => {
    await open({ status: 'PLANNED', route: true })
    expect(await screen.findByText(/48,6 km/)).toBeOnTheScreen()
    expect(screen.getAllByText(/Dự kiến đến/)).toHaveLength(3)
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    expect(screen.queryByText(/Dự kiến đến/)).toBeNull()
    expect(screen.queryByText(/48,6 km/)).toBeNull()
    expect(screen.getAllByText(/trước là điểm/)).toHaveLength(2)
    await fireEvent.press(button('Trả về thứ tự cũ'))
    expect(screen.getAllByText(/Dự kiến đến/)).toHaveLength(3)
    noButton('Chốt thứ tự')
  })

  test('còn phương án xếp hàng dùng được thì hỏi đúng một lần, kèm thứ tự cũ và mới; đồng ý mới gửi', async () => {
    const server = await open({ status: 'PLANNED', route: true, loadPlansStale: [true, false] })
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    await fireEvent.press(button('Chốt thứ tự'))
    const compare = await screen.findByLabelText('So thứ tự cũ và mới')
    expect(within(compare).getAllByText(/Kho Dĩ An/)).toHaveLength(2)
    expect(server.confirmed()).toEqual([])

    await fireEvent.press(button('Giữ thứ tự đang có'))
    expect(server.confirmed()).toEqual([])
    await fireEvent.press(button('Chốt thứ tự'))
    await fireEvent.press(await screen.findByRole('button', { name: 'Chốt thứ tự mới' }))
    expect(await screen.findByText(/Phương án xếp hàng cũ đã lỗi thời/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[102, 101, 103]])
    expect(server.state.loadPlansStale).toEqual([true, true])
    expect(screen.queryByLabelText('So thứ tự cũ và mới')).toBeNull()
  })

  test('mọi phương án đã lỗi thời thì không hỏi', async () => {
    const server = await open({ status: 'PLANNED', route: true, loadPlansStale: [true] })
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    await waitFor(() => expect(server.calls.some((call) => call.path.endsWith('/load-plans'))).toBe(true))
    // Câu trả lời vừa về phải vào màn trước khi bấm; chưa đọc được thì màn hỏi cho chắc
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)) })
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed()).toHaveLength(1)
  })
})
