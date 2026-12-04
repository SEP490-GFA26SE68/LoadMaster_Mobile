import { OfflineGate } from '@/components/OfflineGate'
import { PackageNewScreen } from '@/features/packages/PackageNewScreen'

/** Thêm kiện vào kho kiện. */
export default function PackageNewRoute() {
  return (
    <OfflineGate feature="packages">
      <PackageNewScreen />
    </OfflineGate>
  )
}
