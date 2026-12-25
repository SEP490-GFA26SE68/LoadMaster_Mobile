import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { resetMockDb } from '@/data/mock-db'
import { resetReadNotifications } from '@/features/bell/notification-read'
import { resetNativeMocks } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen, type OfficeRenderOptions } from '@/test/office-flow'
import { ok } from '@/test/driver-backend'
import { clearStored } from '@/test/render'
import { livePlanRead, TRIP_CODE, tripServer, type TripServer, type TripServerState } from '@/test/trip-server'

import { TripDetailScreen } from '../TripDetailScreen'

/*
 * Tối ưu tuyến trên máy chủ giả: chạy ra ba đề xuất, duyệt mới đổi thứ tự giao và chỉ hỏi khi việc duyệt có hậu quả. Tối ưu hỏng thì
 * chuyến vẫn chốt thứ tự được.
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
  await screen.findByRole('header', { name: /iểm giao$|^Stops|^Stop order/ })
  return server
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
/** Nút trong hộp hỏi: cùng tên với nút của đề xuất đứng dưới nó, và được vẽ sau. */
const sheetButton = (name: string) => screen.getAllByRole('button', { name }).at(-1)!
const shownStops = () => screen.getAllByLabelText(/^(Điểm|Stop) \d+ (\/|of) \d+: /).map((row) => String(row.props.accessibilityLabel).split(',')[0])
const optimize = async (name = 'Tối ưu tuyến') => fireEvent.press(await screen.findByRole('button', { name }))

const C_ORDER = ['Điểm 1 / 3: Cửa hàng Biên Hoà', 'Điểm 2 / 3: Siêu thị Thủ Đức', 'Điểm 3 / 3: Kho Dĩ An']
/** A và B giữ thứ tự đang có, C đưa điểm cuối lên đầu. */
const PROPOSALS = [
  [101, 102, 103],
  [101, 102, 103],
  [103, 101, 102],
]
const STALE_WARNING = /Phương án xếp hàng đang có sẽ lỗi thời/

describe('xem và duyệt đề xuất tuyến', () => {
  test('tối ưu ra ba đề xuất và chưa đổi gì; duyệt đề xuất đổi thứ tự thì hỏi một lần rồi chuyến theo tuyến đó', async () => {
    const server = await open({ status: 'PLANNED', nextProposals: PROPOSALS, loadPlansStale: [false] })
    await optimize()
    expect(await screen.findByRole('header', { name: 'Phương án tuyến' })).toBeOnTheScreen()
    for (const label of ['A', 'B', 'C']) expect(screen.getByText(`Phương án ${label}`)).toBeOnTheScreen()
    expect(screen.getByText('Thứ tự điểm: Cửa hàng Biên Hoà → Siêu thị Thủ Đức → Kho Dĩ An')).toBeOnTheScreen()
    expect(screen.getByText('1 điểm trễ hạn')).toBeOnTheScreen()
    expect(server.state.order).toEqual([101, 102, 103])

    await livePlanRead(server)
    await fireEvent.press(button('Duyệt tuyến C'))
    expect(await screen.findByText('Tuyến C đổi thứ tự điểm giao')).toBeOnTheScreen()
    expect(screen.getByText(STALE_WARNING)).toBeOnTheScreen()
    expect(server.posts('/approve')).toBe(0)

    await fireEvent.press(sheetButton('Duyệt tuyến C'))
    expect(await screen.findByText('Đã duyệt phương án tuyến C')).toBeOnTheScreen()
    await waitFor(() => expect(shownStops()).toEqual(C_ORDER))
    expect(screen.queryByText('Tuyến C đổi thứ tự điểm giao')).toBeNull()
    expect(server.posts('/approve')).toBe(1)
    expect(server.state.order).toEqual([103, 101, 102])
  })

  test('chưa có phương án xếp hàng và đề xuất giữ nguyên thứ tự: duyệt ngay, không hỏi', async () => {
    const server = await open({ nextProposals: PROPOSALS })
    await optimize()
    await screen.findByRole('button', { name: 'Duyệt tuyến A' })
    await livePlanRead(server)
    await fireEvent.press(button('Duyệt tuyến A'))
    expect(await screen.findByText('Đã duyệt phương án tuyến A')).toBeOnTheScreen()
    expect(server.posts('/approve')).toBe(1)
    expect(await screen.findByText('Đã lập kế hoạch')).toBeOnTheScreen()
  })

  test('đề xuất giữ nguyên thứ tự nhưng đang có phương án xếp hàng: vẫn hỏi, và "Chưa duyệt" thì không gửi gì', async () => {
    const server = await open({ status: 'PLANNED', nextProposals: PROPOSALS, loadPlansStale: [false] })
    await optimize()
    await screen.findByRole('button', { name: 'Duyệt tuyến B' })
    await livePlanRead(server)
    await fireEvent.press(button('Duyệt tuyến B'))
    expect(await screen.findByText('Duyệt tuyến B?')).toBeOnTheScreen()
    expect(screen.getByText(STALE_WARNING)).toBeOnTheScreen()
    await fireEvent.press(button('Chưa duyệt'))
    await waitFor(() => expect(screen.queryByText('Duyệt tuyến B?')).toBeNull())
    expect(server.posts('/approve')).toBe(0)
  })

  test('chưa đọc được danh sách phương án xếp hàng: vẫn hỏi, bằng câu "nếu có"', async () => {
    const server = await open({ status: 'PLANNED', nextProposals: PROPOSALS })
    server.routes['GET /api/trips/14/load-plans'] = () => new Promise<never>(() => {})
    await optimize()
    await fireEvent.press(await screen.findByRole('button', { name: 'Duyệt tuyến A' }))
    expect(await screen.findByText('Duyệt tuyến A?')).toBeOnTheScreen()
    expect(screen.getByText(/Nếu chuyến đang có phương án xếp hàng thì phương án đó sẽ lỗi thời/)).toBeOnTheScreen()
    expect(screen.queryByText(STALE_WARNING)).toBeNull()
    expect(server.posts('/approve')).toBe(0)
  })

  test('duyệt tuyến xong tự sắp lại: thứ tự cuối cùng là thứ tự tự sắp', async () => {
    const server = await open({ nextProposals: PROPOSALS, loadPlansStale: [false] })
    await optimize()
    await fireEvent.press(await screen.findByRole('button', { name: 'Duyệt tuyến C' }))
    await screen.findByText('Tuyến C đổi thứ tự điểm giao')
    await fireEvent.press(sheetButton('Duyệt tuyến C'))
    await waitFor(() => expect(shownStops()).toEqual(C_ORDER))
    // Câu này hiện khi lệnh duyệt xong hẳn, kể cả lần đọc lại: phương án xếp hàng cũ đã lỗi thời nên lần chốt sau không hỏi lại.
    await screen.findByText('Đã duyệt phương án tuyến C')
    expect(server.state.loadPlansStale).toEqual([true])

    await fireEvent.press(button('Đưa Kho Dĩ An lên trước'))
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/^Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[103, 102, 101]])
    expect(server.state.order).toEqual([103, 102, 101])
    expect(server.state.loadPlansStale).toEqual([true])
  })

  test('duyệt đã lưu mà mất câu trả lời: đọc lại thấy đã duyệt thì báo như duyệt xong, không có câu lỗi', async () => {
    const server = await open({ status: 'PLANNED', nextProposals: PROPOSALS, nextApprove: 'replyLost' })
    await optimize()
    await fireEvent.press(await screen.findByRole('button', { name: 'Duyệt tuyến C' }))
    await fireEvent.press(sheetButton('Duyệt tuyến C'))
    expect(await screen.findByText('Đã duyệt phương án tuyến C')).toBeOnTheScreen()
    await waitFor(() => expect(shownStops()).toEqual(C_ORDER))
    expect(screen.queryByText('Máy chủ phản hồi quá lâu. Thử lại sau.')).toBeNull()
    expect(server.posts('/approve')).toBe(1)
  })

  test('lệnh duyệt không tới nơi: nói lỗi, chưa đổi gì, bấm lại thì duyệt được', async () => {
    const server = await open({ status: 'PLANNED', nextProposals: PROPOSALS, nextApprove: 'lost' })
    await optimize()
    await screen.findByRole('button', { name: 'Duyệt tuyến A' })
    await livePlanRead(server)
    await fireEvent.press(button('Duyệt tuyến A'))
    expect(await screen.findByText('Máy chủ phản hồi quá lâu. Thử lại sau.')).toBeOnTheScreen()
    expect(screen.queryByText(/Đã duyệt phương án tuyến/)).toBeNull()
    await waitFor(() => expect(button('Duyệt tuyến A')).toBeEnabled())
    await fireEvent.press(button('Duyệt tuyến A'))
    expect(await screen.findByText('Đã duyệt phương án tuyến A')).toBeOnTheScreen()
    expect(screen.queryByText('Máy chủ phản hồi quá lâu. Thử lại sau.')).toBeNull()
  })

  test('đề xuất của tập điểm cũ chỉ còn để xem: nút mờ kèm lý do', async () => {
    const server = await open({
      order: [101, 102, 103, 104],
      proposals: ['A', 'B', 'C'].map((label, index) => ({ id: 501 + index, label, objective: 'SHORTEST', order: [101, 102, 103], approved: false, runId: 'run-1' })),
    })
    expect(await screen.findByText(/^Điểm giao của chuyến đã thay đổi sau lần tối ưu này/)).toBeOnTheScreen()
    expect(button('Duyệt tuyến A')).toBeDisabled()
    await fireEvent.press(button('Duyệt tuyến A'))
    expect(server.posts('/approve')).toBe(0)
  })

  test('quản lý công ty xem được đề xuất, không có nút duyệt hay tối ưu', async () => {
    await open({ status: 'PLANNED', proposals: [{ id: 501, label: 'A', objective: 'SHORTEST', order: [101, 102, 103], approved: true, runId: 'run-1' }] }, { email: MANAGER_EMAIL })
    expect(await screen.findByText('Phương án A')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /Duyệt tuyến|Tối ưu tuyến/ })).toBeNull()
  })
})

describe('tối ưu tuyến không xong', () => {
  test('dịch vụ bản đồ hỏng: nói thứ tự không đổi, không có đề xuất, và vẫn chốt được', async () => {
    const server = await open({ maps: 'down' })
    await optimize()
    expect(await screen.findByText('Chưa tối ưu được tuyến. Thứ tự giao không đổi; thử lại sau.')).toBeOnTheScreen()
    expect(screen.queryByText(/GOONG/)).toBeNull()
    expect(screen.queryByRole('header', { name: 'Phương án tuyến' })).toBeNull()
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/^Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[101, 102, 103]])
  })

  test('máy chủ đang chờ thử lại (RETRY): chuyến vẫn sắp và chốt được trong lúc chờ', async () => {
    const server = await open()
    server.routes['GET /api/trips/route-optimization-jobs/job-1'] = () => ok({ jobUuid: 'job-1', status: 'RETRY' })
    await optimize()
    expect(await screen.findByText(/^Dịch vụ bản đồ đang lỗi/)).toBeOnTheScreen()
    await fireEvent.press(button('Đưa Cửa hàng Biên Hoà lên trước'))
    await livePlanRead(server)
    await fireEvent.press(button('Chốt thứ tự'))
    expect(await screen.findByText(/^Đã chốt thứ tự 3 điểm giao/)).toBeOnTheScreen()
    expect(server.confirmed()).toEqual([[101, 103, 102]])
    // Lần chạy kết thúc thì app thôi hỏi máy chủ
    server.routes['GET /api/trips/route-optimization-jobs/job-1'] = () => ok({ jobUuid: 'job-1', status: 'CANCELLED' })
    expect(await screen.findByText('Chưa tối ưu được tuyến. Thứ tự giao không đổi; thử lại sau.')).toBeOnTheScreen()
  })
})

test('tiếng Anh: tối ưu, hỏi lại và duyệt đều có chữ', async () => {
  const server = await open({ status: 'PLANNED', nextProposals: PROPOSALS, loadPlansStale: [false] }, { locale: 'en' })
  await optimize('Optimize route')
  await fireEvent.press(await screen.findByRole('button', { name: 'Approve route C' }))
  await fireEvent.press(sheetButton('Approve route C'))
  await waitFor(() => expect(server.state.order).toEqual([103, 101, 102]))
  await waitFor(() => expect(shownStops()[0]).toMatch(/Cửa hàng Biên Hoà/))
})
