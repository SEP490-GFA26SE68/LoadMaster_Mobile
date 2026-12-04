import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { LeaveToTripList } from '@/features/trips/LeaveToTripList'
import { TripPlanScreen } from '@/features/trips/plan/TripPlanScreen'
import { useTripPlanAvailable } from '@/features/trips/plan/useTripPlanQuery'

/** Phương án 3D đã duyệt của một chuyến, mở từ Chi tiết chuyến. Kho mẫu không có màn này trên app nên về tab Chuyến hàng. */
export default function TripPlanRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>()
  if (!useTripPlanAvailable()) return <LeaveToTripList />
  return (
    <OfflineGate feature="trips">
      <TripPlanScreen key={tripId} tripId={tripId} />
    </OfflineGate>
  )
}
