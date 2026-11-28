import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { CompanyWorkerPayrollScreen } from '@/features/payroll/company/CompanyWorkerPayrollScreen'
import { currentPayrollPeriod, isPayrollPeriodKey } from '@/features/payroll/payroll-period'

/** Phiếu lương một nhân viên kho (`/company-payroll-worker/{mã}?period=YYYY-MM`); kỳ thiếu hoặc không đọc được là tháng này. */
export default function CompanyWorkerPayrollRoute() {
  const { workerId, period } = useLocalSearchParams<{ workerId: string; period?: string }>()
  const month = period !== undefined && isPayrollPeriodKey(period) ? period : currentPayrollPeriod()
  return (
    <OfflineGate feature="payroll">
      <CompanyWorkerPayrollScreen key={`${workerId}-${month}`} workerId={workerId} period={month} />
    </OfflineGate>
  )
}
