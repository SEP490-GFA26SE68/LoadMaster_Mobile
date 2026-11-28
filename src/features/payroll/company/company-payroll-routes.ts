import type { PayrollPeriodKey } from '../payroll-period'

/** Tab Bảng lương kho của quản lý công ty. */
export const COMPANY_PAYROLL_HREF = '/company-payroll' as const

export const COMPANY_PAYROLL_RATES_HREF = '/company-payroll-rates' as const

/** Phiếu lương của một nhân viên kho trong một kỳ. */
export function companyPayrollWorkerHref(workerId: string, period: PayrollPeriodKey) {
  return { pathname: '/company-payroll-worker/[workerId]', params: { workerId, period } } as const
}
