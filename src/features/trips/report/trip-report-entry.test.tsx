import { configure, fireEvent, screen } from '@testing-library/react-native'

import TripReportRoute from '@/app/(app)/trip-report/[tripId]'
import { resetMockDb } from '@/data/mock-db'
import { expoRouter, resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { REPORT_DTO } from '@/test/trip-report-dto'

import { TripDetailScreen } from '../TripDetailScreen'
import * as tripsApi from '../trips-api'
import type { ServerTripDetail } from '../trips-model'
import * as reportApi from './trip-report-api'
import { tripReportOf } from './trip-report-http-mapping'

/* Lối vào màn Báo cáo chuyến: nút ở Chi tiết chuyến của máy chủ và route. Kho mẫu không có báo cáo trên app nên route quay về. */

jest.mock('../trips-api', () => ({
  ...jest.requireActual<typeof import('../trips-api')>('../trips-api'),
  tripsCapabilities: jest.fn(() => ({ manualConfirms: true, shortages: true, requirements: false, planStatus: false })),
  fetchTripDetail: jest.fn(),
  fetchManualConfirmations: jest.fn(async () => []),
  fetchStagingShortages: jest.fn(async () => []),
}))

jest.mock('./trip-report-api', () => ({
  ...jest.requireActual<typeof import('./trip-report-api')>('./trip-report-api'),
  tripReportAvailable: jest.fn(),
  fetchTripReport: jest.fn(),
}))

const available = jest.mocked(reportApi.tripReportAvailable)
const fetchReport = jest.mocked(reportApi.fetchTripReport)
const fetchDetail = jest.mocked(tripsApi.fetchTripDetail)

const DELIVERED: ServerTripDetail = {
  kind: 'server',
  id: 'TRIP-0041',
  name: 'Tuyến Biên Hoà',
  status: 'DELIVERED',
  phase: 'completed',
  departureAt: '2026-10-16T00:30:00.000Z',
  vehicleName: 'Hino 500 · 51C-123.45',
  driverName: 'Trần Văn Dũng',
  depot: null,
  packageCount: 20,
  stops: [],
}
const CANCELLED: ServerTripDetail = { ...DELIVERED, status: 'CANCELLED', phase: 'cancelled', cancelReason: 'Xe hỏng' }

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  router.push.mockReset()
  router.dismissTo.mockReset()
  available.mockReset().mockReturnValue(true)
  fetchReport.mockReset().mockResolvedValue(tripReportOf(REPORT_DTO))
  fetchDetail.mockReset().mockResolvedValue(DELIVERED)
})

async function openDetail(detail: ServerTripDetail) {
  fetchDetail.mockResolvedValue(detail)
  await renderOfficeScreen(<TripDetailScreen tripId="TRIP-0041" />, { email: MANAGER_EMAIL })
  await screen.findByText(/^Chi tiết chuyến đọc từ máy chủ/)
}

test('chuyến đã giao có nút Báo cáo chuyến', async () => {
  await openDetail(DELIVERED)
  await fireEvent.press(screen.getByRole('button', { name: 'Báo cáo chuyến' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/trip-report/[tripId]', params: { tripId: 'TRIP-0041' } })
})

test('chuyến huỷ lúc đang vận chuyển cũng có báo cáo', async () => {
  await openDetail({ ...CANCELLED, cancelledInTransit: true })
  expect(screen.getByRole('button', { name: 'Báo cáo chuyến' })).toBeOnTheScreen()
})

test.each<[string, ServerTripDetail]>([
  ['huỷ trước khi xe chạy', CANCELLED],
  ['còn đang xếp hàng', { ...DELIVERED, status: 'LOADING', phase: 'loading' }],
])('chuyến %s thì không có nút', async (_name, detail) => {
  await openDetail(detail)
  expect(screen.queryByRole('button', { name: 'Báo cáo chuyến' })).toBeNull()
})

test('nguồn không có báo cáo thì không có nút', async () => {
  available.mockReturnValue(false)
  await openDetail(DELIVERED)
  expect(screen.queryByRole('button', { name: 'Báo cáo chuyến' })).toBeNull()
})

test('route mở báo cáo của đúng chuyến trên đường dẫn', async () => {
  jest.spyOn(expoRouter, 'useLocalSearchParams').mockReturnValue({ tripId: 'TRIP-0041' })
  await renderOfficeScreen(<TripReportRoute />, { email: MANAGER_EMAIL })
  expect(await screen.findByText('TRIP-0041 · Tuyến Biên Hoà')).toBeOnTheScreen()
  expect(fetchReport).toHaveBeenCalledWith('TRIP-0041')
})

test('route của nguồn không có báo cáo về tab Chuyến hàng, không đọc gì', async () => {
  available.mockReturnValue(false)
  await renderOfficeScreen(<TripReportRoute />, { email: MANAGER_EMAIL })
  expect(router.dismissTo).toHaveBeenCalledWith('/trip-list')
  expect(fetchReport).not.toHaveBeenCalled()
})
