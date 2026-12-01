import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { PackageEditScreen } from '@/features/packages/PackageEditScreen'

/** Sửa một kiện. */
export default function PackageEditRoute() {
  const { packageId } = useLocalSearchParams<{ packageId: string }>()
  return (
    <OfflineGate feature="packages">
      <PackageEditScreen key={packageId} packageId={packageId} />
    </OfflineGate>
  )
}
