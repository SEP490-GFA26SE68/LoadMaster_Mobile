import { isStale } from '@/lib/mock-db'
import { notSupported } from '@/lib/office-backend'

import { sessionDb } from '../trips-mock'
import type { StopOrderApi } from './stop-order-api'
import { loadPlanStateOf } from './stop-order-model'

/** Nguồn kho mẫu, như bản web: kho tự kiểm vai trò, tập điểm và pha của chuyến; tối ưu tuyến áp thứ tự ngay nên không có đề xuất để duyệt. */
export function mockStopOrderApi(): StopOrderApi {
  return {
    routeProposals: false,
    async confirmStopOrder(tripId, stopIds) {
      const { orderChanged, loadPlansMarkedStale, routeAvailable, stops, warnings } = await sessionDb().confirmStopOrder(tripId, stopIds)
      return {
        orderChanged,
        loadPlansMarkedStale,
        routeAvailable,
        stops: stops.map(({ stopId, number, plannedArrival }) => ({ stopId, number, ...(plannedArrival === null ? {} : { plannedArrival }) })),
        notices: warnings,
      }
    },
    async optimizeRoute(tripId) {
      await sessionDb().optimizeTripRoute(tripId)
    },
    async fetchActiveRoute(tripId) {
      const eta = await sessionDb().getTripEta(tripId)
      return eta === null ? null : { distanceKm: eta.totalKm, totalMinutes: eta.totalMinutes }
    },
    fetchRouteProposals: notSupported,
    approveRouteProposal: notSupported,
    async fetchLoadPlanState(tripId) {
      const db = sessionDb()
      const [trip, revisions] = await Promise.all([db.getTrip(tripId), db.listRevisions(tripId)])
      return loadPlanStateOf(revisions.map((revision) => isStale(revision, trip)))
    },
  }
}
