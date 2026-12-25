import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetReadNotifications } from '@/features/bell/notification-read'
import { fail, type Reply } from '@/test/driver-backend'
import { resetNativeMocks } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen, type OfficeRenderOptions } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { livePlanRead, TRIP_CODE, tripServer, type TripServer, type TripServerState } from '@/test/trip-server'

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
const STALE = /Phương án xếp hàng cũ đã lỗi thời/
const TIMEOUT = 'Máy chủ phản hồi quá lâu. Thử lại sau.'
const SWAPPED = ['Điểm 1 / 3: Kho Dĩ An', 'Điểm 2 / 3: Siêu thị Thủ Đức', 'Điểm 3 / 3: Cửa hàng Biên Hoà']

describe('máy chủ từ chối', () => {
  test('điểm giao vừa đổi (STOP_ORDER_INVALID): nói rõ, đọc lại chuyến, giữ thứ tự đang sắp và gộp điểm mới', async () => {
    const server = await open({ nextConfirm: { status: 400, code: 'STOP_ORDER_INVALID' } })
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    await livePlanRead(server)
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
    await livePlanRead(server)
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
    await livePlanRead(server)
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(TIMEOUT)).toBeOnTheScreen()
    expect(screen.queryByText(/Đã chốt thứ tự/)).toBeNull()
    expect(shownStops()).toEqual(SWAPPED)
    expect(server.state).toMatchObject({ status: 'DRAFT', order: [101, 102, 103] })

    // Lần hỏng làm app bỏ điều đang nhớ và đọc lại phương án
    await livePlanRead(server, 2)
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[102, 101, 103], [102, 101, 103]])
    expect(screen.queryByText(TIMEOUT)).toBeNull()
  })

  test('câu trả lời không về nhưng máy chủ đã lưu: đọc lại chuyến và báo đã chốt, không báo lỗi', async () => {
    const server = await open({ nextConfirm: 'replyLost' })
    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    await livePlanRead(server)
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(screen.queryByText(TIMEOUT)).toBeNull()
    expect(shownStops()).toEqual(SWAPPED)
    expect(server.state).toMatchObject({ status: 'PLANNED', order: [102, 101, 103] })
    noButton('Chốt thứ tự')
  })

  describe('chưa đọc được danh sách phương án xếp hàng: coi như còn phương án và hỏi trước, kể cả chuyến Nháp', () => {
    const ASKED = 'Đổi thứ tự điểm giao?'
    const SURE = /^Chuyến đang có phương án xếp hàng theo thứ tự cũ/
    const MAYBE = /^Nếu chuyến đang có phương án xếp hàng/
    test.each([
      ['đọc lỗi', () => fail(500)],
      ['chưa đọc xong', () => new Promise<never>(() => {})],
    ])('%s', async (_name, reply) => {
      const server = await open({ loadPlansStale: [false] })
      server.routes['GET /api/trips/14/load-plans'] = reply
      await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
      await fireEvent.press(button('Chốt thứ tự'))
      expect(await screen.findByText(ASKED)).toBeOnTheScreen()
      expect(screen.getByText(MAYBE)).toBeOnTheScreen()
      expect(screen.queryByText(SURE)).toBeNull()
      expect(server.confirmed()).toHaveLength(0)
    })

    test('đọc được là còn phương án thì nói chắc', async () => {
      const server = await open({ loadPlansStale: [false] })
      await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
      await livePlanRead(server)
      await fireEvent.press(button('Chốt thứ tự'))
      expect(await screen.findByText(ASKED)).toBeOnTheScreen()
      expect(screen.getByText(SURE)).toBeOnTheScreen()
      expect(screen.queryByText(MAYBE)).toBeNull()
    })
  })

  describe('đã lưu mà mất câu trả lời: nói đúng về phương án xếp hàng', () => {
    const DONE = 'Đã chốt thứ tự 3 điểm giao'
    const PLANS = 'GET /api/trips/14/load-plans'
    /** `unread`: câu trả lời của lần đọc phương án trước khi bấm, để app chưa biết chuyến có phương án hay không. */
    const change = async (patch: Partial<TripServerState>, unread?: () => Reply | Promise<Reply>) => {
      const server = await open({ status: 'PLANNED', route: true, loadPlansStale: [false], nextConfirm: 'replyLost', ...patch })
      const read = server.routes[PLANS]!
      if (unread) {
        server.routes[PLANS] = unread
        const { afterWrite } = server.state
        server.state.afterWrite = () => {
          server.routes[PLANS] = read
          afterWrite?.()
        }
      }
      await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
      if (!unread) await livePlanRead(server)
      await fireEvent.press(button('Chốt thứ tự'))
      await fireEvent.press(await screen.findByRole('button', { name: 'Chốt thứ tự mới' }))
      await screen.findByText(new RegExp(DONE))
      expect(screen.queryByText(TIMEOUT)).toBeNull()
      expect(server.confirmed()).toHaveLength(1)
      return server
    }

    test('đọc lại không còn phương án dùng được: nói phải xếp hàng lại', async () => {
      await change({})
      expect(screen.getByText(STALE)).toBeOnTheScreen()
    })

    test('không đọc lại được danh sách phương án: thứ tự đã đổi và lúc bấm còn phương án, nên vẫn nói', async () => {
      await change({ afterWrite: () => { mockServer!.routes['GET /api/trips/14/load-plans'] = () => fail(500) } })
      expect(screen.getByText(STALE)).toBeOnTheScreen()
    })

    test('đọc lại vẫn còn phương án dùng được (đã xếp hàng lại): không nói lỗi thời', async () => {
      await change({ afterWrite: () => { mockServer!.state.loadPlansStale = [true, false] } })
      expect(screen.getByText(DONE)).toBeOnTheScreen()
      expect(screen.queryByText(STALE)).toBeNull()
    })

    const never = () => new Promise<never>(() => {})
    const readAgain = (server: TripServer, before: number) =>
      waitFor(() => expect(server.calls.filter((call) => call.path.endsWith('/load-plans')).length).toBeGreaterThan(before))

    test.each([
      ['chưa đọc xong', never],
      ['đọc lỗi', () => fail(500)],
    ])('chuyến không có phương án nào, lúc bấm %s: không nói lỗi thời', async (_name, unread) => {
      const server = await change({ loadPlansStale: [] }, unread)
      await readAgain(server, 1)
      await livePlanRead(server)
      expect(screen.getByText(DONE)).toBeOnTheScreen()
      expect(screen.queryByText(STALE)).toBeNull()
    })

    test('lúc bấm chưa đọc được và đọc lại cũng không được: không biết thì không nói', async () => {
      const server = await change({ afterWrite: () => { mockServer!.routes[PLANS] = () => fail(500) } }, () => fail(500))
      await readAgain(server, 1)
      await livePlanRead(server)
      expect(screen.getByText(DONE)).toBeOnTheScreen()
      expect(screen.queryByText(STALE)).toBeNull()
    })

    test('lúc bấm chưa đọc xong, đọc lại thấy phương án đã lỗi thời: nói phải xếp hàng lại', async () => {
      await change({}, never)
      expect(await screen.findByText(STALE)).toBeOnTheScreen()
    })

    test('chốt đúng thứ tự cũ: không nói gì về phương án xếp hàng', async () => {
      await open({ loadPlansStale: [false], nextConfirm: 'replyLost' })
      await fireEvent.press(button('Chốt thứ tự'))
      expect(await screen.findByText(DONE)).toBeOnTheScreen()
      expect(screen.queryByText(STALE)).toBeNull()
    })
  })

  describe('mất câu trả lời và chuyến không còn sắp được', () => {
    const lose = async (nextConfirm: TripServerState['nextConfirm'], status: TripServerState['status']) => {
      await open({ nextConfirm, afterWrite: () => { mockServer!.state.status = status } })
      await fireEvent.press(button('Chốt thứ tự'))
      await waitFor(() => noButton('Chốt thứ tự'))
    }

    test('chuyến vừa bị huỷ: nói chuyến đã huỷ, không báo đã chốt, không mời thử lại', async () => {
      await lose('replyLost', 'CANCELLED')
      expect(await screen.findByText('Chuyến đã bị huỷ nên không chốt thứ tự giao được nữa.')).toBeOnTheScreen()
      expect(screen.queryByText(/Đã chốt thứ tự/)).toBeNull()
      expect(screen.queryByText(TIMEOUT)).toBeNull()
    })

    test('kho vừa bắt đầu xếp: nói thứ tự đang hiện là thứ tự của chuyến', async () => {
      await lose('replyLost', 'LOADING')
      expect(await screen.findByText('Kho đã bắt đầu soạn hàng nên không đổi thứ tự giao được nữa. Chuyến giao theo thứ tự đang hiện.')).toBeOnTheScreen()
      expect(screen.queryByText(/Đã chốt thứ tự/)).toBeNull()
      expect(screen.queryByText(TIMEOUT)).toBeNull()
    })

    test('máy chủ từ chối vì chuyến đã huỷ: không nói là chuyến đang vận hành', async () => {
      await open()
      mockServer!.state.status = 'CANCELLED'
      await fireEvent.press(button('Chốt thứ tự'))
      expect(await screen.findByText('Chuyến đã bị huỷ nên không chốt thứ tự giao được nữa.')).toBeOnTheScreen()
      expect(screen.queryByText(/pha vận hành/)).toBeNull()
    })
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
