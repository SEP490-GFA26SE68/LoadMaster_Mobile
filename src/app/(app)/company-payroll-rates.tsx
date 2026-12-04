import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { CompanyPayrollRatesScreen } from '@/features/payroll/company/CompanyPayrollRatesScreen'
import { isPayrollGroup } from '@/features/payroll/company/payroll-groups'

/** Mức lương một nhóm (`/company-payroll-rates?group=driver|dispatcher|warehouse`); nhóm thiếu hoặc lạ là tài xế. */
export default function CompanyPayrollRatesRoute() {
  const { group } = useLocalSearchParams<{ group?: string }>()
  const shown = isPayrollGroup(group) ? group : 'driver'
  return (
    <OfflineGate feature="payroll">
      <CompanyPayrollRatesScreen key={shown} group={shown} />
    </OfflineGate>
  )
}
