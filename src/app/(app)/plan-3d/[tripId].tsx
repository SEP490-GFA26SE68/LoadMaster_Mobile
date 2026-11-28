import { Redirect, useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { WAREHOUSE_LIST } from '@/features/warehouse/session-routes'
import { useWarehouseCapabilities } from '@/features/warehouse/useWarehouseQueries'
import { ServerPlan3DScreen } from '@/features/warehouse/viewer3d/ServerPlan3DScreen'

/**
 * Màn xem phương án 3D đã duyệt của một chuyến (chỉ đọc; `tripId` là mã số chuyến của máy chủ). Kho mẫu không có màn này: nguồn `warehouse`
 * không phải máy chủ thì về danh sách chuyến của kho. Đổi chuyến là dựng lại màn từ đầu.
 */
export default function Plan3DRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>()
  const { backend } = useWarehouseCapabilities()
  if (!backend) return <Redirect href={WAREHOUSE_LIST} />
  return (
    <OfflineGate feature="warehouse">
      <ServerPlan3DScreen key={tripId} tripId={tripId} />
    </OfflineGate>
  )
}
