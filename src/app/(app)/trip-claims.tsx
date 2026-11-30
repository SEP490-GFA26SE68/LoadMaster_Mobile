import { OfflineGate } from '@/components/OfflineGate'
import { TripClaimsScreen } from '@/features/trips/claims/TripClaimsScreen'
import { useTripClaimsAvailable } from '@/features/trips/claims/useTripClaimsQueries'
import { LeaveToTripList } from '@/features/trips/LeaveToTripList'

/** Phiếu xin chuyến còn chờ của công ty, mở từ tab Chuyến hàng. Kho mẫu không có phiếu nên về tab Chuyến hàng. */
export default function TripClaimsRoute() {
  if (!useTripClaimsAvailable()) return <LeaveToTripList />
  return (
    <OfflineGate feature="trips">
      <TripClaimsScreen />
    </OfflineGate>
  )
}
