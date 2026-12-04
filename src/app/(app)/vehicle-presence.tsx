import { OfflineGate } from '@/components/OfflineGate'
import { LeaveToWarehouseList } from '@/features/warehouse/LeaveToWarehouseList'
import { VehiclePresenceScreen } from '@/features/warehouse/presence/VehiclePresenceScreen'
import { useWarehouseCapabilities } from '@/features/warehouse/useWarehouseQueries'

/** "Xe ở kho" của nhân viên kho. Kho mẫu không có việc này: nguồn `warehouse` không phải máy chủ thì về danh sách chuyến của kho. */
export default function VehiclePresenceRoute() {
  const { backend } = useWarehouseCapabilities()
  if (!backend) return <LeaveToWarehouseList />
  return (
    <OfflineGate feature="warehouse">
      <VehiclePresenceScreen />
    </OfflineGate>
  )
}
