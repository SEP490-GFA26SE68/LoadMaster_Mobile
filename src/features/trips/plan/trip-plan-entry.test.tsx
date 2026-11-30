import { configure, fireEvent, screen } from '@testing-library/react-native'

import TripPlanRoute from '@/app/(app)/trip-plan/[tripId]'
import { resetMockDb } from '@/data/mock-db'
import { expoRouter, resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'
import { LOAD_PLAN, PLAN_TRIP, VEHICLE_CONFIG } from '@/test/trip-plan-dto'

import { TripDetailScreen } from '../TripDetailScreen'
import * as tripsApi from '../trips-api'
import type { ServerTripDetail } from '../trips-model'
import * as planApi from './trip-plan-api'
import { tripPlanOf } from './trip-plan-http-mapping'

/* Lối vào màn Phương án 3D: nút ở Chi tiết chuyến của máy chủ và route. Kho mẫu không có màn này trên app nên route quay về. */

jest.mock('../trips-api', () => ({
  ...jest.requireActual<typeof import('../trips-api')>('../trips-api'),
  tripsCapabilities: jest.fn(() => ({ manualConfirms: true, shortages: true, requirements: false, planStatus: false })),
  fetchTripDetail: jest.fn(),
  fetchManualConfirmations: jest.fn(async () => []),
  fetchStagingShortages: jest.fn(async () => []),
}))

jest.mock('./trip-plan-api', () => ({
  ...jest.requireActual<typeof import('./trip-plan-api')>('./trip-plan-api'),
  tripPlanAvailable: jest.fn(),
  fetchTripPlan: jest.fn(),
}))

const available = jest.mocked(planApi.tripPlanAvailable)
const fetchPlan = jest.mocked(planApi.fetchTripPlan)
const fetchDetail = jest.mocked(tripsApi.fetchTripDetail)

const PLANNED: ServerTripDetail = {
  kind: 'server',
  id: 'TRIP-0041',
  name: 'Tuyến Biên Hoà',
  status: 'PLANNED',
  phase: 'planning',
  departureAt: '2026-10-16T00:30:00.000Z',
  vehicleName: 'Hino 500 · 51C-123.45',
  driverName: 'Trần Văn Dũng',
  depot: null,
  packageCount: 20,
  stops: [],
}

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  router.push.mockReset()
  router.dismissTo.mockReset()
  available.mockReset().mockReturnValue(true)
  fetchPlan.mockReset().mockResolvedValue(tripPlanOf(PLAN_TRIP, LOAD_PLAN, VEHICLE_CONFIG))
  fetchDetail.mockReset()
})

async function openDetail(detail: ServerTripDetail) {
  fetchDetail.mockResolvedValue(detail)
  await renderOfficeScreen(<TripDetailScreen tripId="TRIP-0041" />, { email: MANAGER_EMAIL })
  await screen.findByText(/^Chi tiết chuyến đọc từ máy chủ/)
}

test('chuyến đã lập kế hoạch có nút Phương án 3D', async () => {
  await openDetail(PLANNED)
  await fireEvent.press(screen.getByRole('button', { name: 'Phương án 3D' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/trip-plan/[tripId]', params: { tripId: 'TRIP-0041' } })
})

test('chuyến đã giao có cả phương án lẫn báo cáo khi nguồn có cả hai', async () => {
  await openDetail({ ...PLANNED, status: 'DELIVERED', phase: 'completed' })
  expect(screen.getByRole('button', { name: 'Phương án 3D' })).toBeOnTheScreen()
})

test.each<[string, ServerTripDetail]>([
  ['còn Nháp', { ...PLANNED, status: 'DRAFT' }],
  ['đã huỷ', { ...PLANNED, status: 'CANCELLED', phase: 'cancelled' }],
])('chuyến %s thì không có nút', async (_name, detail) => {
  await openDetail(detail)
  expect(screen.queryByRole('button', { name: 'Phương án 3D' })).toBeNull()
})

test('nguồn không có phương án thì không có nút', async () => {
  available.mockReturnValue(false)
  await openDetail(PLANNED)
  expect(screen.queryByRole('button', { name: 'Phương án 3D' })).toBeNull()
})

test('câu ghi chú không nói thiếu phương án hay báo cáo khi app đã có', async () => {
  await openDetail(PLANNED)
  expect(screen.queryByText(/phương án xếp hàng/)).toBeNull()
})

test('route mở phương án của đúng chuyến trên đường dẫn', async () => {
  jest.spyOn(expoRouter, 'useLocalSearchParams').mockReturnValue({ tripId: 'TRIP-0041' })
  await renderOfficeScreen(<TripPlanRoute />, { email: MANAGER_EMAIL })
  expect(await screen.findByText('TRIP-0041 · Hino 500 · 51C-123.45')).toBeOnTheScreen()
  expect(fetchPlan).toHaveBeenCalledWith('TRIP-0041')
})

test('route của nguồn không có phương án về tab Chuyến hàng, không đọc gì', async () => {
  available.mockReturnValue(false)
  await renderOfficeScreen(<TripPlanRoute />, { email: MANAGER_EMAIL })
  expect(router.dismissTo).toHaveBeenCalledWith('/trip-list')
  expect(fetchPlan).not.toHaveBeenCalled()
})
