import { OfflineGate } from '@/components/OfflineGate'
import { CompanyPayrollScreen } from '@/features/payroll/company/CompanyPayrollScreen'

/** Tab Bảng lương kho của quản lý công ty; mất mạng khi đọc ghi máy chủ thì có dải "Mất kết nối" và nút ghi mờ. */
export default function CompanyPayrollRoute() {
  return (
    <OfflineGate feature="payroll">
      <CompanyPayrollScreen />
    </OfflineGate>
  )
}
