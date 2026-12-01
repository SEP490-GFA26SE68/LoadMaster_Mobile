import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { VehicleDetailScreen } from '@/features/fleet/VehicleDetailScreen'

/** Thông số một xe. */
export default function VehicleDetailRoute() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>()
  return (
    <OfflineGate feature="fleet">
      <VehicleDetailScreen key={vehicleId} vehicleId={vehicleId} />
    </OfflineGate>
  )
}
