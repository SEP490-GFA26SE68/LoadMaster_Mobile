import { configure, fireEvent, screen } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { REPORT_DTO } from '@/test/trip-report-dto'

import * as reportApi from './trip-report-api'
import { tripReportOf } from './trip-report-http-mapping'
import type { TripReport } from './trip-report-model'
import { TripReportScreen } from './TripReportScreen'

/* Màn Báo cáo chuyến của nguồn máy chủ: chỉ đọc, số nào máy chủ không trả thì không có dòng. */

jest.mock('./trip-report-api', () => ({
  ...jest.requireActual<typeof import('./trip-report-api')>('./trip-report-api'),
  fetchTripReport: jest.fn(),
}))

const fetchReport = jest.mocked(reportApi.fetchTripReport)
const REPORT = tripReportOf(REPORT_DTO)

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  fetchReport.mockReset()
})

async function open(report: TripReport) {
  fetchReport.mockResolvedValue(report)
  await renderOfficeScreen(<TripReportScreen tripId="TRIP-0041" />, { email: MANAGER_EMAIL })
  await screen.findByText('TRIP-0041 · Tuyến Biên Hoà')
}

const labelled = (label: string) => expect(screen.getByLabelText(label)).toBeOnTheScreen()

test('đầu màn nêu chuyến và kết quả: điểm đã xong, kiện đã giao, sự cố, thời gian xếp và giao', async () => {
  await open(REPORT)
  expect(fetchReport).toHaveBeenCalledWith('TRIP-0041')
  expect(screen.getByText('18 / 20 kiện đã giao · 3 sự cố')).toBeOnTheScreen()
  labelled('Điểm giao đã xong: 2 / 2')
  labelled('Kiện đã giao: 18 / 20')
  labelled('Sự cố: 3. 3 kiện gặp sự cố')
  labelled('Thời gian xếp: 1 giờ 10 phút. 06:00 – 07:10 · 16/10/2026')
  labelled('Thời gian giao: 4 giờ 30 phút. Từ lúc tài xế xuất phát tới khi hoàn tất điểm cuối')
})

test('mỗi điểm có số kiện, giờ dự kiến, giờ đến thật, hạn và mức đến; đứng theo thứ tự điểm', async () => {
  await open(REPORT)
  const stops = screen.getAllByText(/^(Siêu thị Biên Hoà|Kho Long Thành)$/).map((node) => node.props.children)
  expect(stops).toEqual(['Siêu thị Biên Hoà', 'Kho Long Thành'])
  expect(screen.getByText('Đến kịp hạn')).toBeOnTheScreen()
  expect(screen.getByText('Đến trễ hạn')).toBeOnTheScreen()
  for (const label of ['Đã dỡ: 12 / 12', 'Đã dỡ: 6 / 8', 'Hoàn trả: 2', 'Dự kiến đến: 09:00 · 16/10/2026', 'Đến thật: 11:10 · 16/10/2026', 'Hạn giao: 11:00 · 16/10/2026', 'Hoàn tất: 12:00 · 16/10/2026']) {
    expect(screen.getAllByLabelText(label).length).toBeGreaterThan(0)
  }
})

test('điểm chưa tới dùng mức hạn của tuyến và nói chưa đến, chưa xong; không có hạn thì nói không có hạn', async () => {
  const [first] = REPORT.stops
  if (!first) throw new Error('fixture thiếu điểm')
  await open({
    ...REPORT,
    stops: [{ ...first, arrivedAt: null, arrivedOnTime: null, plannedStatus: 'AT_RISK', deadline: null, plannedEta: null, completed: false, completedAt: null }],
  })
  expect(screen.getByText('Sát hạn')).toBeOnTheScreen()
  expect(screen.queryByText('Đến kịp hạn')).toBeNull()
  labelled('Đến thật: Chưa đến')
  labelled('Dự kiến đến: Chưa có')
  labelled('Hạn giao: Không có hạn')
  labelled('Hoàn tất: Chưa xong')
  labelled('Điểm giao đã xong: 0 / 1')
})

test('thông tin chuyến có tuyến, xe, tài xế, giờ và số kiện theo bước', async () => {
  await open(REPORT)
  for (const label of [
    'Xe: Hino 500 · 51C-123.45',
    'Tài xế: Trần Văn Dũng',
    'Giờ xuất phát kế hoạch: 07:30 · 16/10/2026',
    'Kiện của chuyến: 22',
    'Đã soạn vào khu chờ: 21',
    'Đã xếp lên xe: 20',
    'Hỏng, bỏ lại kho: 1',
    'Giao xong: 12:00 · 16/10/2026',
  ]) {
    labelled(label)
  }
  expect(screen.queryByText('Lý do chở chung khác loại hàng')).toBeNull()
})

test('đối chiếu tách quét QR, gõ mã, xác nhận tay; máy chủ cũ chỉ có bằng nhãn', async () => {
  await open(REPORT)
  labelled('Soạn hàng: Quét QR 18 · Gõ mã 3 · Xác nhận tay 0')
  labelled('Dỡ hàng: Quét QR 16 · Gõ mã 0 · Xác nhận tay 2')
})

test('máy chủ cũ không tách cách quét thì một số bằng nhãn; không có số kiện thì bỏ các dòng đó', async () => {
  await open({ ...REPORT, packages: null, verifications: [{ step: 'LOADING', label: 20, qr: null, code: null, manual: 1 }] })
  labelled('Xếp hàng: Bằng nhãn 20 · Xác nhận tay 1')
  expect(screen.queryByText('Kiện đã giao')).toBeNull()
  expect(screen.queryByText('Kiện của chuyến')).toBeNull()
  expect(screen.queryByText(/kiện đã giao ·/)).toBeNull()
})

test('sự cố cấp chuyến, tuyến đã đổi kèm MOCK RESULT, xác nhận tay kèm người gửi và người duyệt', async () => {
  await open(REPORT)
  expect(screen.getByText('Tắc đường')).toBeOnTheScreen()
  expect(screen.getByText('Kẹt xe cầu Đồng Nai')).toBeOnTheScreen()
  expect(screen.getByText('Báo lúc 10:00 16/10 bởi Trần Văn Dũng · Dự kiến chậm 25 phút · Xe đang tới điểm 2')).toBeOnTheScreen()
  expect(screen.getByText('Đã xử lý lúc 10:20 16/10 bởi Lê Thị Hoa')).toBeOnTheScreen()
  expect(screen.getByText('Tuyến đã chọn lúc 10:10 16/10: Đường vành đai · 31,5 km · 48 phút tới điểm 2')).toBeOnTheScreen()
  expect(screen.getAllByText('MOCK RESULT')).toHaveLength(1)
  expect(screen.getByText('BH-014')).toBeOnTheScreen()
  expect(screen.getByText('Dỡ hàng · điểm 2')).toBeOnTheScreen()
  expect(screen.getByText('Gửi lúc 11:00 16/10 bởi Trần Văn Dũng · Nhãn rách / mất')).toBeOnTheScreen()
  expect(screen.getByText('Duyệt lúc 11:05 16/10 bởi Lê Thị Hoa')).toBeOnTheScreen()
  expect(screen.getByText('Số liệu máy chủ đếm từ dữ liệu kho và tài xế đã ghi.')).toBeOnTheScreen()
})

test('không sự cố, không xác nhận tay, không đổi tuyến thì nói rõ và không có nhãn mock', async () => {
  await open({ ...REPORT, exceptions: [], reroutes: [], manualConfirms: [], verifications: [] })
  expect(screen.getByText('Chuyến không có sự cố cấp chuyến.')).toBeOnTheScreen()
  expect(screen.getByText('Chuyến không có xác nhận tay.')).toBeOnTheScreen()
  expect(screen.queryByText('MOCK RESULT')).toBeNull()
  expect(screen.queryByText('Đối chiếu kiện')).toBeNull()
})

test('chuyến bị huỷ lúc đang vận chuyển nêu lý do và số kiện hoàn trả', async () => {
  await open({ ...REPORT, cancellation: { reason: 'Xe hỏng giữa đường', inTransit: true, returned: 7 }, deliveryMinutes: null, completedAt: null })
  expect(screen.getByText('Chuyến bị huỷ lúc đang vận chuyển. Lý do: Xe hỏng giữa đường 7 kiện chưa giao thành Hoàn trả.')).toBeOnTheScreen()
  expect(screen.queryByText('Thời gian giao')).toBeNull()
  labelled('Giao xong: Chưa có')
})

test('máy chủ từ chối thì nói chuyến chưa có báo cáo và cho thử lại', async () => {
  fetchReport.mockRejectedValueOnce(new ApiError('TRIP_REPORT_NOT_AVAILABLE')).mockResolvedValue(REPORT)
  await renderOfficeScreen(<TripReportScreen tripId="TRIP-0041" />, { email: MANAGER_EMAIL })
  expect(await screen.findByText('Chuyến chưa có báo cáo: chỉ chuyến đã giao hoặc bị huỷ lúc đang vận chuyển mới có.')).toBeOnTheScreen()
  await fireEvent.press(screen.getByText('Thử lại'))
  expect(await screen.findByText('TRIP-0041 · Tuyến Biên Hoà')).toBeOnTheScreen()
})

test('nút quay lại về màn trước', async () => {
  await open(REPORT)
  await fireEvent.press(screen.getByLabelText('Quay lại'))
  expect(router.back).toHaveBeenCalled()
})
