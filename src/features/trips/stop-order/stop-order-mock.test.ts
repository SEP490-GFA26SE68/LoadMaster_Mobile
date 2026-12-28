import { getMockDb, resetMockDb } from '@/data/mock-db'
import { SEED_PASSWORD, tripStatus } from '@/lib/mock-db'
import { twoCartonTrip } from '@/test/mock-db-samples'
import { DISPATCHER_EMAIL, MANAGER_EMAIL } from '@/test/office-flow'
import { LOADING_TRIP, READY_TRIP } from '@/test/warehouse-flow'

import * as api from './stop-order-api'

/**
 * Nguồn kho mẫu của khối thứ tự điểm giao. Luật của kho đã test ở bản web; ở đây giữ phần app đọc: kết quả chốt, tuyến có hay không, và
 * phương án xếp hàng còn hiệu lực hay không.
 */

const signIn = (email: string) => getMockDb().authenticate(email, SEED_PASSWORD)

/** Chuyến nháp ba điểm, chưa điểm nào có toạ độ. */
async function draftTrip(): Promise<string> {
  await signIn(DISPATCHER_EMAIL)
  return (await getMockDb().createTrip(twoCartonTrip())).id
}

const storedTrip = (tripId: string) => getMockDb().getTrip(tripId)

beforeEach(resetMockDb)

test('mọi lệnh đòi phiên', async () => {
  await expect(api.confirmStopOrder(READY_TRIP, ['STOP-01'])).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
  await expect(api.optimizeRoute(READY_TRIP)).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
  await expect(api.fetchActiveRoute(READY_TRIP)).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
  await expect(api.fetchLoadPlanState(READY_TRIP)).rejects.toMatchObject({ code: 'NOT_SIGNED_IN' })
})

test('chuyến nháp chưa có toạ độ: chốt 3, 1, 2 là chuyến đã lập kế hoạch, không giờ đến nào', async () => {
  const tripId = await draftTrip()

  await expect(api.confirmStopOrder(tripId, ['STOP-03', 'STOP-01', 'STOP-02'])).resolves.toEqual({
    orderChanged: true,
    loadPlansMarkedStale: false,
    routeAvailable: false,
    stops: [
      { stopId: 'STOP-03', number: 1 },
      { stopId: 'STOP-01', number: 2 },
      { stopId: 'STOP-02', number: 3 },
    ],
    notices: ['MISSING_STOP_COORDINATES'],
  })

  const trip = await storedTrip(tripId)
  expect(trip.stops.map((stop) => stop.id)).toEqual(['STOP-03', 'STOP-01', 'STOP-02'])
  expect(tripStatus(trip)).toBe('PLANNED')
  await expect(api.fetchActiveRoute(tripId)).resolves.toBeNull()
})

test('đổi thứ tự của chuyến đã có phương án: phương án cũ lỗi thời', async () => {
  await signIn(DISPATCHER_EMAIL)
  await expect(api.fetchLoadPlanState(READY_TRIP)).resolves.toBe('live')
  await expect(api.fetchActiveRoute(READY_TRIP)).resolves.toEqual({ distanceKm: expect.any(Number), totalMinutes: expect.any(Number) })

  const ids = (await storedTrip(READY_TRIP)).stops.map((stop) => stop.id)
  const outcome = await api.confirmStopOrder(READY_TRIP, [...ids].reverse())
  expect(outcome).toMatchObject({ orderChanged: true, loadPlansMarkedStale: true, routeAvailable: true, notices: [] })
  expect(outcome.stops.every((stop) => stop.plannedArrival !== undefined)).toBe(true)
  await expect(api.fetchLoadPlanState(READY_TRIP)).resolves.toBe('stale')
})

test('tối ưu tuyến áp thứ tự ngay, không sinh đề xuất chờ duyệt', async () => {
  await signIn(DISPATCHER_EMAIL)
  expect(api.routeProposalsSupported()).toBe(false)
  await api.optimizeRoute(READY_TRIP)
  expect((await storedTrip(READY_TRIP)).stopOrder).toBeDefined()
  await expect(api.fetchRouteProposals(READY_TRIP)).rejects.toMatchObject({ code: 'NOT_SUPPORTED' })
  await expect(api.approveRouteProposal('41')).rejects.toMatchObject({ code: 'NOT_SUPPORTED' })
})

test('kho từ chối: quản lý công ty, danh sách điểm thiếu, chuyến đã sang pha vận hành', async () => {
  const tripId = await draftTrip()
  await expect(api.confirmStopOrder(tripId, ['STOP-01', 'STOP-02'])).rejects.toMatchObject({ code: 'STOP_ORDER_INVALID' })
  const loading = (await storedTrip(LOADING_TRIP)).stops.map((stop) => stop.id)
  await expect(api.confirmStopOrder(LOADING_TRIP, loading)).rejects.toMatchObject({ code: 'TRIP_LOCKED' })

  await signIn(MANAGER_EMAIL)
  await expect(api.confirmStopOrder(tripId, ['STOP-01', 'STOP-02', 'STOP-03'])).rejects.toMatchObject({ code: 'ROLE_NOT_ALLOWED' })
})
