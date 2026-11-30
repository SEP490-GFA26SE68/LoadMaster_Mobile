/**
 * Hàm → endpoint backend.
 *   fetchPendingClaims   GET /api/trip-claims?status=PENDING
 */
import { createAdapter } from '@/data/adapter'
import { notSupported } from '@/lib/office-backend'

import { httpTripClaimsApi } from './trip-claims-http'
import type { PendingTripClaim } from './trip-claims-model'

/** Hợp đồng của màn Phiếu xin chuyến. Đi theo nguồn của chuyến: kho mẫu không có phiếu xin chuyến nên `available` là `false`. */
export type TripClaimsApi = {
  readonly available: boolean
  /** Phiếu còn chờ của cả công ty, phiếu gửi trước đứng trước. */
  fetchPendingClaims(): Promise<PendingTripClaim[]>
}

const adapter = createAdapter<TripClaimsApi>('trips', {
  mock: () => ({ available: false, fetchPendingClaims: notSupported }),
  http: () => httpTripClaimsApi(),
})

/** Nguồn đang dùng có phiếu xin chuyến không. */
export function tripClaimsAvailable(): boolean {
  return adapter().available
}

// GET /api/trip-claims?status=PENDING
export function fetchPendingClaims(): Promise<PendingTripClaim[]> {
  return adapter().fetchPendingClaims()
}
