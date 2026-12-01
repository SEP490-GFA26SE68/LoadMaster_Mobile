import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { CompanyDriverPayrollScreen } from '@/features/payroll/company/CompanyDriverPayrollScreen'
import { currentPayrollPeriod, isPayrollPeriodKey } from '@/features/payroll/payroll-period'

/** Phiếu lương một tài xế (`/company-payroll-driver/{mã}?period=YYYY-MM`); kỳ thiếu hoặc không đọc được là tháng này. */
export default function CompanyDriverPayrollRoute() {
  const { driverId, period } = useLocalSearchParams<{ driverId: string; period?: string }>()
  const month = period !== undefined && isPayrollPeriodKey(period) ? period : currentPayrollPeriod()
  return (
    <OfflineGate feature="payroll">
      <CompanyDriverPayrollScreen key={`${driverId}-${month}`} driverId={driverId} period={month} />
    </OfflineGate>
  )
}
