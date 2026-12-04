import { OfflineGate } from '@/components/OfflineGate'
import { FleetListScreen } from '@/features/fleet/FleetListScreen'

/** Đội xe của công ty, mở từ lưới lối tắt của tab Tổng quan. */
export default function FleetListRoute() {
  return (
    <OfflineGate feature="fleet">
      <FleetListScreen />
    </OfflineGate>
  )
}
