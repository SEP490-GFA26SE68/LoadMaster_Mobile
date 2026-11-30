import { useQuery } from '@tanstack/react-query'

import { fetchPendingClaims, tripClaimsAvailable } from './trip-claims-api'

/** Dưới gốc `['trips']`: một lệnh ghi của chuyến làm mới cả danh sách phiếu. */
export const TRIP_CLAIMS_KEY = ['trips', 'claims'] as const

/** Nguồn chưa sẵn (cấu hình sai, backend chưa nối) là không có phiếu xin chuyến. */
export function useTripClaimsAvailable(): boolean {
  try {
    return tripClaimsAvailable()
  } catch {
    return false
  }
}

/** Phiếu xin chuyến còn chờ. Tài xế gửi và rút phiếu ở máy khác nên đọc lại mỗi lần mở. */
export function usePendingTripClaims(enabled = true) {
  return useQuery({ queryKey: TRIP_CLAIMS_KEY, queryFn: () => fetchPendingClaims(), enabled, staleTime: 0 })
}
