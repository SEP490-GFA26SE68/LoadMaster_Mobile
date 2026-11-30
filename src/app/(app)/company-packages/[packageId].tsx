import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { PackageDetailScreen } from '@/features/packages/PackageDetailScreen'

/** Chi tiết một kiện. */
export default function PackageDetailRoute() {
  const { packageId } = useLocalSearchParams<{ packageId: string }>()
  return (
    <OfflineGate feature="packages">
      <PackageDetailScreen key={packageId} packageId={packageId} />
    </OfflineGate>
  )
}
