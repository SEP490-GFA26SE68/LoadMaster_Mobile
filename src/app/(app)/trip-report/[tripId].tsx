import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { LeaveToTripList } from '@/features/trips/LeaveToTripList'
import { TripReportScreen } from '@/features/trips/report/TripReportScreen'
import { useTripReportAvailable } from '@/features/trips/report/useTripReportQuery'

/** Báo cáo một chuyến, mở từ Chi tiết chuyến. Kho mẫu không có báo cáo trên app nên về tab Chuyến hàng. */
export default function TripReportRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>()
  if (!useTripReportAvailable()) return <LeaveToTripList />
  return (
    <OfflineGate feature="trips">
      <TripReportScreen key={tripId} tripId={tripId} />
    </OfflineGate>
  )
}
