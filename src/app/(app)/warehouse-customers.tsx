import { OfflineGate } from '@/components/OfflineGate'
import { ShippingCustomersScreen } from '@/features/warehouse/customers/ShippingCustomersScreen'

/** Khách gửi hàng của nhân viên kho, mở từ đầu tab Kho kiện. */
export default function WarehouseCustomersRoute() {
  return (
    <OfflineGate feature="warehouse">
      <ShippingCustomersScreen />
    </OfflineGate>
  )
}
