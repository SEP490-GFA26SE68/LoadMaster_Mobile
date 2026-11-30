/**
 * Hàm → endpoint backend.
 *   fetchTripPlan   GET /api/trips/{id}/load-plans, GET /api/vehicles/{id}/config
 */
import { createAdapter } from '@/data/adapter'
import { notSupported } from '@/lib/office-backend'

import { httpTripPlanApi } from './trip-plan-http'
import type { TripPlan } from './trip-plan-model'

/** Hợp đồng của màn Phương án 3D. Đi theo nguồn của chuyến: kho mẫu của app không có màn này nên `available` là `false`. */
export type TripPlanApi = {
  readonly available: boolean
  /** Phương án đã duyệt mới nhất của chuyến; chuyến chưa duyệt phương án nào thì `plan` là `null`. */
  fetchTripPlan(tripId: string): Promise<TripPlan>
}

const adapter = createAdapter<TripPlanApi>('trips', {
  mock: () => ({ available: false, fetchTripPlan: notSupported }),
  http: () => httpTripPlanApi(),
})

/** Nguồn đang dùng có màn Phương án 3D không. */
export function tripPlanAvailable(): boolean {
  return adapter().available
}

// GET /api/trips/{id}/load-plans, GET /api/vehicles/{id}/config
export function fetchTripPlan(tripId: string): Promise<TripPlan> {
  return adapter().fetchTripPlan(tripId)
}
