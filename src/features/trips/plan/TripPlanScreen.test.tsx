import { act, configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { LOAD_PLAN, PLAN_TRIP, VEHICLE_CONFIG } from '@/test/trip-plan-dto'

import { fetchTripPlan } from './trip-plan-api'
import { tripPlanOf } from './trip-plan-http-mapping'
import { TripPlanScreen } from './TripPlanScreen'

/* Màn Phương án 3D của quản lý công ty (chỉ đọc). WebView giả ghi lại lệnh gửi cho khung 3D và cho test gửi tin của trang. */

jest.mock('./trip-plan-api', () => ({ ...jest.requireActual('./trip-plan-api'), fetchTripPlan: jest.fn() }))
const fetchPlan = jest.mocked(fetchTripPlan)

const mockWebView = { inject: jest.fn(), props: {} as Record<string, unknown> }

jest.mock('react-native-webview', () => {
  const { createElement, forwardRef, useImperativeHandle } = jest.requireActual<typeof import('react')>('react')
  const { View } = jest.requireActual<typeof import('react-native')>('react-native')
  const WebView = forwardRef((props: Record<string, unknown>, ref) => {
    useImperativeHandle(ref, () => ({ injectJavaScript: mockWebView.inject }))
    mockWebView.props = props
    return createElement(View, { testID: props.testID as string })
  })
  return { WebView }
})

const PLAN = tripPlanOf(PLAN_TRIP, LOAD_PLAN, VEHICLE_CONFIG)
const row = (code: string) => screen.getByRole('button', { name: new RegExp(code) })
const lastCommand = () => String(mockWebView.inject.mock.calls.at(-1)?.[0] ?? '')

async function pageSays(data: unknown) {
  await act(async () => (mockWebView.props.onMessage as (event: unknown) => void)({ nativeEvent: { data: JSON.stringify(data) } }))
}

const openScreen = () => renderOfficeScreen(<TripPlanScreen tripId="TRIP-0041" />, { email: MANAGER_EMAIL })

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  router.back.mockReset()
  router.replace.mockReset()
  fetchPlan.mockReset().mockResolvedValue(PLAN)
  mockWebView.inject.mockClear()
  mockWebView.props = {}
})

test('vẽ phương án đã duyệt và liệt kê kiện theo thứ tự xếp, không có kết quả xếp', async () => {
  await openScreen()
  expect(await screen.findByText('TRIP-0041 · Hino 500 · 51C-123.45')).toBeOnTheScreen()
  await pageSays({ kind: 'ready' })

  expect(fetchPlan).toHaveBeenCalledWith('TRIP-0041')
  expect(lastCommand()).toContain('"mode":"preview"')
  expect(lastCommand()).toContain('"loadPlanId":8')
  expect(row('LB-001')).toHaveTextContent(/^1.*LB-001/)
  expect(row('LB-002')).toHaveTextContent(/^2.*LB-002/)
  expect(screen.queryByText('Chưa xếp')).toBeNull()
})

test('chọn một dòng thì khung 3D làm nổi kiện và thẻ nói về kiện đó', async () => {
  await openScreen()
  await screen.findByText('Kiện trong phương án')
  await pageSays({ kind: 'ready' })

  await fireEvent.press(row('LB-001'))
  expect(lastCommand()).toContain('"selectedId":"501"')
  expect(screen.getByLabelText('Mã kiện: LB-001')).toBeOnTheScreen()
  expect(screen.getByLabelText('Điểm giao: Điểm 2 · Kho Long Thành')).toBeOnTheScreen()
  expect(screen.getByLabelText('Khối lượng: 24,5 kg')).toBeOnTheScreen()
  expect(screen.queryByText('Trạng thái')).toBeNull()

  await fireEvent.press(screen.getByRole('button', { name: 'Xem toàn bộ kiện' }))
  expect(screen.queryByText('Mã kiện')).toBeNull()
  expect(lastCommand()).toContain('"selectedId":null')
})

test('chạm kiện trên khung 3D là chọn kiện đó, mã lạ thì bỏ', async () => {
  await openScreen()
  await screen.findByText('Kiện trong phương án')
  await pageSays({ kind: 'ready' })

  await pageSays({ kind: 'select', id: '502' })
  expect(screen.getByLabelText('Mã kiện: LB-002')).toBeOnTheScreen()
  await pageSays({ kind: 'select', id: '999' })
  expect(screen.getByLabelText('Mã kiện: LB-002')).toBeOnTheScreen()
})

test('chuyến chưa có phương án đã duyệt thì nói rõ, không có khung 3D', async () => {
  fetchPlan.mockResolvedValue(tripPlanOf(PLAN_TRIP, undefined, null))
  await openScreen()
  expect(await screen.findByText('Chuyến chưa có phương án đã duyệt')).toBeOnTheScreen()
  expect(screen.queryByTestId('warehouse-3d')).toBeNull()
})

test('phương án lỗi thời thì chỉ có lý do và nút làm mới', async () => {
  fetchPlan.mockResolvedValue(tripPlanOf(PLAN_TRIP, { ...LOAD_PLAN, stale: true }, null))
  await openScreen()
  expect(await screen.findByText('Phương án đã lỗi thời — chờ điều phối viên tối ưu và duyệt lại.')).toBeOnTheScreen()
  expect(screen.queryByTestId('warehouse-3d')).toBeNull()
  expect(screen.queryByText('Kiện trong phương án')).toBeNull()

  fetchPlan.mockResolvedValue(PLAN)
  await fireEvent.press(screen.getByRole('button', { name: 'Làm mới phương án' }))
  expect(await screen.findByTestId('warehouse-3d')).toBeOnTheScreen()
})

test('không đọc được xe thì vẫn có danh sách kiện', async () => {
  fetchPlan.mockResolvedValue(tripPlanOf(PLAN_TRIP, LOAD_PLAN, null))
  await openScreen()
  expect(await screen.findByText('Không đọc được thông số xe của phương án nên không vẽ được khung 3D. Danh sách kiện vẫn ở dưới.')).toBeOnTheScreen()
  expect(screen.queryByTestId('warehouse-3d')).toBeNull()
  expect(row('LB-001')).toBeOnTheScreen()
})

test('khung 3D không chạy được thì còn danh sách kiện', async () => {
  await openScreen()
  await screen.findByText('Kiện trong phương án')
  await pageSays({ kind: 'unavailable', reason: 'webgl' })
  expect(screen.getByText('Không xem được khung 3D trên máy này. Danh sách kiện vẫn ở dưới.')).toBeOnTheScreen()
  expect(row('LB-001')).toBeOnTheScreen()
})

test('đọc lại ra phương án khác thì bỏ kiện đang chọn và nói vì sao', async () => {
  await openScreen()
  await screen.findByText('Kiện trong phương án')
  await fireEvent.press(row('LB-001'))

  fetchPlan.mockResolvedValue(tripPlanOf(PLAN_TRIP, { ...LOAD_PLAN, id: 12 }, VEHICLE_CONFIG))
  await fireEvent.press(screen.getByRole('button', { name: 'Làm mới phương án' }))
  await waitFor(() => expect(screen.queryByText('Mã kiện')).toBeNull())
  expect(screen.getByText('Phương án đã thay đổi nên đã bỏ kiện đang chọn.')).toBeOnTheScreen()
})

test('đọc lỗi thì báo lỗi và đọc lại được', async () => {
  fetchPlan.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'))
  await openScreen()
  const retry = await screen.findByRole('button', { name: 'Thử lại' })
  await fireEvent.press(retry)
  expect(await screen.findByText('Kiện trong phương án')).toBeOnTheScreen()
})

test('mở thẳng bằng liên kết thì nút quay lại về danh sách chuyến', async () => {
  router.canGoBack.mockReturnValueOnce(false)
  await openScreen()
  await screen.findByText('Kiện trong phương án')
  await fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }))
  expect(router.replace).toHaveBeenCalledWith('/trip-list')
})
