import { useQuery } from '@tanstack/react-query'

import { fetchTripReport, tripReportAvailable } from './trip-report-api'

/** Nguồn chưa sẵn (cấu hình sai, backend chưa nối) là không có báo cáo chuyến. */
export function useTripReportAvailable(): boolean {
  try {
    return tripReportAvailable()
  } catch {
    return false
  }
}

export function useTripReport(tripId: string) {
  return useQuery({ queryKey: ['trips', tripId, 'report'], queryFn: () => fetchTripReport(tripId), staleTime: 0 })
}
