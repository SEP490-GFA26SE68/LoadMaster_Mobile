import { api, isApiError, type ApiClient } from '@/data/http'
import { withStatusCode } from '@/lib/office-backend'

import { readTripDetail } from '../trips-http'
import type { TripPlanApi } from './trip-plan-api'
import type { TripLoadPlansDto, VehicleConfigDto } from './trip-plan-http-dto'
import { tripPlanOf } from './trip-plan-http-mapping'

/** Cấu hình của một xe; xe không còn, hay người xem không đọc được xe, là `null` (vẫn xem được danh sách kiện). Lỗi khác thì báo ra. */
async function readVehicle(client: ApiClient, vehicleId: number | null | undefined): Promise<VehicleConfigDto | null> {
  if (vehicleId == null) return null
  try {
    return await withStatusCode(client.get<VehicleConfigDto>(`/api/vehicles/${vehicleId}/config`), { 404: 'VEHICLE_NOT_FOUND' })
  } catch (error) {
    if (isApiError(error) && (error.status === 403 || error.status === 404)) return null
    throw error
  }
}

/** Nguồn backend của màn Phương án 3D: phương án đã duyệt của chuyến và cấu hình xe của chính phương án đó (chuyến có thể đã đổi xe). */
export function httpTripPlanApi({ client = api }: { readonly client?: () => ApiClient } = {}): TripPlanApi {
  return {
    available: true,

    // GET /api/trips/{id}/load-plans, GET /api/vehicles/{id}/config
    async fetchTripPlan(tripId) {
      const http = client()
      const { trip } = await readTripDetail(http, tripId)
      const { approvedPlanId, plans } = await http.get<TripLoadPlansDto>(`/api/trips/${trip.id}/load-plans`)
      const plan = approvedPlanId == null ? undefined : plans?.find((row) => row.id === approvedPlanId)
      if (plan === undefined || plan.stale === true) return tripPlanOf(trip, plan, null)
      return tripPlanOf(trip, plan, await readVehicle(http, plan.vehicleId ?? trip.vehicleId))
    },
  }
}
