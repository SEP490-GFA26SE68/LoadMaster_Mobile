import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { CompanyDispatcherPayrollScreen } from '@/features/payroll/company/CompanyDispatcherPayrollScreen'
import { currentPayrollPeriod, isPayrollPeriodKey } from '@/features/payroll/payroll-period'

/** Phiếu lương một điều phối viên (`/company-payroll-dispatcher/{mã}?period=YYYY-MM`); kỳ thiếu hoặc không đọc được là tháng này. */
export default function CompanyDispatcherPayrollRoute() {
  const { dispatcherId, period } = useLocalSearchParams<{ dispatcherId: string; period?: string }>()
  const month = period !== undefined && isPayrollPeriodKey(period) ? period : currentPayrollPeriod()
  return (
    <OfflineGate feature="payroll">
      <CompanyDispatcherPayrollScreen key={`${dispatcherId}-${month}`} dispatcherId={dispatcherId} period={month} />
    </OfflineGate>
  )
}
