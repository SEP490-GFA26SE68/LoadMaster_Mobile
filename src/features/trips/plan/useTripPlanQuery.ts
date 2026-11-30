import { useQuery } from '@tanstack/react-query'

import { fetchTripPlan, tripPlanAvailable } from './trip-plan-api'

/** Nguồn chưa sẵn (cấu hình sai, backend chưa nối) là không có màn Phương án 3D. */
export function useTripPlanAvailable(): boolean {
  try {
    return tripPlanAvailable()
  } catch {
    return false
  }
}

export function useTripPlan(tripId: string) {
  return useQuery({ queryKey: ['trips', tripId, 'plan'], queryFn: () => fetchTripPlan(tripId), staleTime: 0 })
}
