import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'

import { ApiError } from '@/data/http'
import { stopColor } from '@/lib/stops'
import { renderApp } from '@/test/render'

import { fetchServerPlan } from '../warehouse-server-api'
import type { ServerLoadingSession, ServerPlacement } from '../warehouse-server-model'
import { ServerPlan3DScreen } from './ServerPlan3DScreen'

/*
 * Màn xem phương án 3D đã duyệt (chỉ đọc). Phương án đọc qua `fetchServerPlan` giả; WebView giả giữ props của lần vẽ mới nhất để test gửi
 * tin của trang, và ghi lại mọi lệnh `injectJavaScript` để test đọc kiện đang chọn mà màn gửi cho khung 3D.
 */

jest.mock('../warehouse-server-api', () => ({ ...jest.requireActual('../warehouse-server-api'), fetchServerPlan: jest.fn() }))
const fetchPlan = jest.mocked(fetchServerPlan)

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

const placement = (id: string, sequence: number, extra: Partial<ServerPlacement> = {}): ServerPlacement => ({
  id,
  packageId: `4${sequence}`,
  name: `Thùng hàng ${sequence}`,
  barcode: null,
  packageCode: `DMX-0${sequence}`,
  qrToken: `qr-${id}`,
  x: 0,
  y: 0,
  z: 0,
  lengthCm: 60,
  widthCm: 40,
  heightCm: 40,
  weightKg: 12.5,
  sequence,
  stopSequence: 1,
  stopName: 'Điện máy Xanh Biên Hoà',
  ...extra,
})

const PLAN: ServerLoadingSession = {
  tripId: '51',
  code: 'TRIP-51',
  vehicle: 'Xe tải 1,5 tấn',
  licensePlate: null,
  vehiclePresence: null,
  box: { innerLengthCm: 420, innerWidthCm: 180, innerHeightCm: 190 },
  placements: [
    placement('901', 1),
    placement('902', 2, { stopSequence: 2, stopName: 'Kho Thủ Đức', weightKg: 8 }),
    placement('903', 3, { weightKg: null }),
  ],
  outcomes: { '901': 'confirmed', '902': 'damaged' },
  staging: {},
  stagingRequired: false,
  stagingComplete: true,
  pendingManual: 0,
  completed: false,
  loadPlanId: '77',
  executionId: '5',
  source: { tripId: 51, loadPlanId: 77 },
}

const row = (code: string) => screen.getByRole('button', { name: new RegExp(code) })
const lastCommand = () => String(mockWebView.inject.mock.calls.at(-1)?.[0] ?? '')

async function pageSays(data: unknown) {
  await act(async () => (mockWebView.props.onMessage as (event: unknown) => void)({ nativeEvent: { data: JSON.stringify(data) } }))
}

async function openScreen() {
  await renderApp(<ServerPlan3DScreen tripId="51" />)
  expect(await screen.findByText('Kiện trong phương án')).toBeOnTheScreen()
  await pageSays({ kind: 'ready' })
}

beforeEach(() => {
  fetchPlan.mockReset()
  fetchPlan.mockResolvedValue(PLAN)
  mockWebView.inject.mockClear()
  mockWebView.props = {}
})

afterEach(() => {
  jest.useRealTimers()
})

test('lists every placement with its outcome', async () => {
  await openScreen()

  expect(fetchPlan).toHaveBeenCalledWith('51')
  expect(screen.getByTestId('warehouse-3d')).toBeOnTheScreen()
  expect(row('DMX-01')).toHaveTextContent(/Thùng hàng 1.*Đã xếp/)
  expect(row('DMX-02')).toHaveTextContent(/Thùng hàng 2.*Hỏng · bỏ lại kho/)
  expect(row('DMX-03')).toHaveTextContent(/Thùng hàng 3.*Chưa xếp/)
  expect(row('DMX-01')).toHaveStyle({ minHeight: 56 })
  // Màn chỉ đọc: không ô gõ mã, không nút ghi nào của phiên
  expect(screen.queryByRole('button', { name: 'Đối chiếu kiện' })).toBeNull()
  expect(screen.queryByLabelText('Mã kiện')).toBeNull()
  expect(lastCommand()).toContain('"mode":"preview"')
  expect(lastCommand()).toContain('"selectedId":null')
})

test('selecting a row sends its id to the 3D view and shows the info card', async () => {
  await openScreen()

  await fireEvent.press(row('DMX-02'))

  expect(lastCommand()).toContain('"selectedId":"902"')
  expect(lastCommand()).toContain('"source":{"kind":"server","session":{"tripId":51,"loadPlanId":77}}')
  expect(screen.getByLabelText('Mã kiện: DMX-02')).toBeOnTheScreen()
  expect(screen.getByLabelText('Điểm giao: Điểm 2 · Kho Thủ Đức')).toBeOnTheScreen()
  expect(screen.getByLabelText('Kích thước: 60 × 40 × 40 cm')).toBeOnTheScreen()
  expect(screen.getByLabelText('Khối lượng: 8 kg')).toBeOnTheScreen()
  expect(screen.getByLabelText('Thứ tự xếp: 2')).toBeOnTheScreen()
  expect(screen.getByLabelText('Trạng thái: Hỏng · bỏ lại kho')).toBeOnTheScreen()
  const coloured = screen.root?.queryAll((node) => node.type === 'View' && StyleSheet.flatten(node.props.style)?.backgroundColor === stopColor(2))
  expect(coloured?.length).toBeGreaterThan(0)
  expect(row('DMX-02')).toBeSelected()
})

test('select from the 3D view updates the info card', async () => {
  await openScreen()

  await pageSays({ kind: 'select', id: '903' })
  expect(screen.getByLabelText('Mã kiện: DMX-03')).toBeOnTheScreen()
  expect(screen.getByLabelText('Trạng thái: Chưa xếp')).toBeOnTheScreen()
  // Máy chủ không trả khối lượng: thẻ bỏ dòng đó
  expect(screen.queryByText('Khối lượng')).toBeNull()
  expect(lastCommand()).toContain('"selectedId":"903"')

  await pageSays({ kind: 'select', id: null })
  expect(screen.queryByText('Mã kiện')).toBeNull()
})

test('ignores a select from the 3D view for a package the plan does not have', async () => {
  await openScreen()
  await fireEvent.press(row('DMX-02'))

  await pageSays({ kind: 'select', id: '999' })

  expect(screen.getByLabelText('Mã kiện: DMX-02')).toBeOnTheScreen()
  expect(row('DMX-02')).toBeSelected()
  expect(lastCommand()).toContain('"selectedId":"902"')
})

test('the all-packages button clears the selection', async () => {
  await openScreen()
  expect(screen.queryByRole('button', { name: 'Xem toàn bộ kiện' })).toBeNull()

  await fireEvent.press(row('DMX-01'))
  await fireEvent.press(screen.getByRole('button', { name: 'Xem toàn bộ kiện' }))

  expect(screen.queryByText('Mã kiện')).toBeNull()
  expect(row('DMX-01')).not.toBeSelected()
  expect(lastCommand()).toContain('"selectedId":null')
})

test('clears the selection when the plan geometry changes', async () => {
  await openScreen()
  await fireEvent.press(row('DMX-02'))

  // Lần đọc sau chỉ đổi tiến độ: giữ lựa chọn, không câu nào
  fetchPlan.mockResolvedValue({ ...PLAN, outcomes: { ...PLAN.outcomes, '903': 'confirmed' } })
  await fireEvent.press(screen.getByRole('button', { name: 'Làm mới phương án' }))
  await waitFor(() => expect(row('DMX-03')).toHaveTextContent(/Đã xếp/))
  expect(screen.getByLabelText('Trạng thái: Hỏng · bỏ lại kho')).toBeOnTheScreen()
  expect(screen.queryByText(/Phương án đã thay đổi/)).toBeNull()

  // Điều phối viên duyệt lại: kiện dời chỗ — bỏ lựa chọn cũ và nói vì sao
  fetchPlan.mockResolvedValue({ ...PLAN, placements: PLAN.placements.map((p) => (p.id === '902' ? { ...p, x: 60 } : p)) })
  await fireEvent.press(screen.getByRole('button', { name: 'Làm mới phương án' }))
  expect(await screen.findByText(/Phương án đã thay đổi/)).toBeOnTheScreen()
  expect(screen.queryByText('Mã kiện')).toBeNull()
  expect(lastCommand()).toContain('"selectedId":null')
})

test('keeps the list when the scene is unavailable', async () => {
  await openScreen()

  await pageSays({ kind: 'unavailable', reason: 'scene' })

  expect(screen.getByText('Không xem được khung 3D trên máy này. Danh sách kiện vẫn ở dưới.')).toBeOnTheScreen()
  expect(screen.queryByTestId('warehouse-3d')).toBeNull()
  await fireEvent.press(row('DMX-01'))
  expect(screen.getByLabelText('Mã kiện: DMX-01')).toBeOnTheScreen()
})

test('shows the stale reason', async () => {
  fetchPlan.mockRejectedValue(new ApiError('PLAN_STALE', { status: 409 }))
  await renderApp(<ServerPlan3DScreen tripId="51" />)

  expect(await screen.findByText('Phương án đã lỗi thời — chờ điều phối viên tối ưu và duyệt lại.')).toBeOnTheScreen()
  expect(screen.queryByTestId('warehouse-3d')).toBeNull()
  expect(screen.getByRole('button', { name: 'Làm mới phương án' })).toBeOnTheScreen()
})

test('refresh refetches', async () => {
  await openScreen()
  expect(fetchPlan).toHaveBeenCalledTimes(1)

  await fireEvent.press(screen.getByRole('button', { name: 'Làm mới phương án' }))

  expect(fetchPlan).toHaveBeenCalledTimes(2)
})

test('says when it stopped refreshing after 20 minutes', async () => {
  jest.useFakeTimers()
  await renderApp(<ServerPlan3DScreen tripId="51" />)
  await act(() => jest.advanceTimersByTimeAsync(0))
  const stopped = 'Đã ngừng tự đọc lại sau 20 phút. Bấm Làm mới để đọc lại phương án.'
  expect(screen.queryByText(stopped)).toBeNull()

  await act(() => jest.advanceTimersByTimeAsync(20 * 60_000))

  expect(screen.getByText(stopped)).toBeOnTheScreen()
})
