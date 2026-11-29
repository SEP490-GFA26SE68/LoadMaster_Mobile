import { OfflineGate } from '@/components/OfflineGate'
import { CompanyPayrollRatesScreen } from '@/features/payroll/company/CompanyPayrollRatesScreen'

/** Mức lương nhân viên kho của công ty, mở từ tab Bảng lương. */
export default function CompanyPayrollRatesRoute() {
  return (
    <OfflineGate feature="payroll">
      <CompanyPayrollRatesScreen />
    </OfflineGate>
  )
}
