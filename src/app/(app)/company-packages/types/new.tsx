import { OfflineGate } from '@/components/OfflineGate'
import { PackageTypeNewScreen } from '@/features/packages/types/PackageTypeNewScreen'

export default function PackageTypeNewRoute() {
  return (
    <OfflineGate feature="packages">
      <PackageTypeNewScreen />
    </OfflineGate>
  )
}
