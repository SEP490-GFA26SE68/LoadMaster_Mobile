import type { PayrollPeriodKey } from '../payroll-period'
import type { PayrollGroup } from './payroll-groups'

/** Tab Bảng lương của quản lý công ty. */
export const COMPANY_PAYROLL_HREF = '/company-payroll' as const

/** Mức lương của một nhóm. */
export function companyPayrollRatesHref(group: PayrollGroup) {
  return { pathname: '/company-payroll-rates', params: { group } } as const
}

/** Phiếu lương của một người trong một kỳ; mỗi nhóm một màn. */
export function companyPayrollPersonHref(group: PayrollGroup, personId: string, period: PayrollPeriodKey) {
  switch (group) {
    case 'driver':
      return { pathname: '/company-payroll-driver/[driverId]', params: { driverId: personId, period } } as const
    case 'dispatcher':
      return { pathname: '/company-payroll-dispatcher/[dispatcherId]', params: { dispatcherId: personId, period } } as const
    case 'warehouse':
      return { pathname: '/company-payroll-worker/[workerId]', params: { workerId: personId, period } } as const
  }
}
