import { OfflineGate } from '@/components/OfflineGate'
import { CompanyWarehousesScreen } from '@/features/company-warehouses/CompanyWarehousesScreen'

/** Kho bãi của công ty, mở từ lưới lối tắt của tab Tổng quan. */
export default function CompanyWarehousesRoute() {
  return (
    <OfflineGate feature="companyWarehouses">
      <CompanyWarehousesScreen />
    </OfflineGate>
  )
}
