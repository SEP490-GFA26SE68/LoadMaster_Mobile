import { OfflineGate } from '@/components/OfflineGate'
import { PackageListScreen } from '@/features/packages/PackageListScreen'

/** Kho kiện của công ty, mở từ lưới lối tắt của tab Tổng quan. */
export default function PackageListRoute() {
  return (
    <OfflineGate feature="packages">
      <PackageListScreen />
    </OfflineGate>
  )
}
