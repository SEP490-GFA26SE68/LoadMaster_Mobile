import { OfflineGate } from '@/components/OfflineGate'
import { PackageTypeListScreen } from '@/features/packages/types/PackageTypeListScreen'

export default function PackageTypesRoute() {
  return (
    <OfflineGate feature="packages">
      <PackageTypeListScreen />
    </OfflineGate>
  )
}
