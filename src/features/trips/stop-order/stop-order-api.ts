/**
 * Hàm → endpoint backend.
 *   confirmStopOrder       POST /api/trips/{id}/confirm-stop-order
 *   optimizeRoute          POST /api/trips/{id}/optimize-route, GET /api/trips/route-optimization-jobs/{jobUuid}
 *   fetchActiveRoute       GET /api/trips/{id}/route-plans/active
 *   fetchRouteProposals    GET /api/trips/{id}/route-plans
 *   approveRouteProposal   POST /api/route-plans/{id}/approve
 *   fetchLoadPlanState     GET /api/trips/{id}/load-plans
 */
import { createAdapter } from '@/data/adapter'

import { httpStopOrderApi } from './stop-order-http'
import { mockStopOrderApi } from './stop-order-mock'
import type { KnownLoadPlanState, RouteFigures, RouteJobStatus, RouteProposal, StopOrderOutcome } from './stop-order-model'

/** Thứ tự điểm giao và tuyến của một chuyến. Chuyến không cần có tuyến: chốt thứ tự là đủ để xếp hàng và giao. */
export type StopOrderApi = {
  /**
   * Tối ưu tuyến ở nguồn này sinh đề xuất A · B · C chờ duyệt. Kho mẫu thì không: tối ưu xong là áp thứ tự mới ngay, như bản web, nên màn
   * hỏi trước khi chạy.
   */
  readonly routeProposals: boolean
  /** Lưu thứ tự giao: mọi điểm của chuyến, mỗi điểm đúng một lần. Gọi lại cùng thứ tự không đổi gì. */
  confirmStopOrder(tripId: string, stopIds: readonly string[]): Promise<StopOrderOutcome>
  /** Chạy tối ưu tuyến tới khi xong; `onStatus` báo mỗi lần tình trạng đổi. */
  optimizeRoute(tripId: string, onStatus?: (status: RouteJobStatus) => void): Promise<void>
  /** `null`: chuyến chưa có tuyến, là chuyện bình thường. */
  fetchActiveRoute(tripId: string): Promise<RouteFigures | null>
  /** Đề xuất của mọi lần tối ưu, lần mới nhất trước. */
  fetchRouteProposals(tripId: string): Promise<RouteProposal[]>
  approveRouteProposal(proposalId: string): Promise<void>
  /** Chuyến chưa có phương án xếp hàng nào, mọi cái đã lỗi thời, hay còn cái dùng được — đổi thứ tự giao là cái đó lỗi thời. */
  fetchLoadPlanState(tripId: string): Promise<KnownLoadPlanState>
}

const adapter = createAdapter<StopOrderApi>('trips', { mock: () => mockStopOrderApi(), http: () => httpStopOrderApi() })

export function routeProposalsSupported(): boolean {
  return adapter().routeProposals
}

// POST /api/trips/{id}/confirm-stop-order
export function confirmStopOrder(tripId: string, stopIds: readonly string[]): Promise<StopOrderOutcome> {
  return adapter().confirmStopOrder(tripId, stopIds)
}

// POST /api/trips/{id}/optimize-route, GET /api/trips/route-optimization-jobs/{jobUuid}
export function optimizeRoute(tripId: string, onStatus?: (status: RouteJobStatus) => void): Promise<void> {
  return adapter().optimizeRoute(tripId, onStatus)
}

// GET /api/trips/{id}/route-plans/active
export function fetchActiveRoute(tripId: string): Promise<RouteFigures | null> {
  return adapter().fetchActiveRoute(tripId)
}

// GET /api/trips/{id}/route-plans
export function fetchRouteProposals(tripId: string): Promise<RouteProposal[]> {
  return adapter().fetchRouteProposals(tripId)
}

// POST /api/route-plans/{id}/approve
export function approveRouteProposal(proposalId: string): Promise<void> {
  return adapter().approveRouteProposal(proposalId)
}

// GET /api/trips/{id}/load-plans
export function fetchLoadPlanState(tripId: string): Promise<KnownLoadPlanState> {
  return adapter().fetchLoadPlanState(tripId)
}
