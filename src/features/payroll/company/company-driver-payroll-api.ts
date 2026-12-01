/**
 * Hàm → endpoint backend (quản lý công ty); mỗi nguồn là một adapter (`company-driver-payroll-mock.ts` kho mẫu,
 * `company-driver-payroll-http.ts` backend). Gán tài xế cho chuyến (`PUT /api/company/payroll/trips/{tripId}/drivers`) ở web.
 *   listDriverPayrollRates       GET    /api/company/payroll/settings
 *   saveDriverPayrollRate        PUT    /api/company/payroll/settings
 *   setDriverBaseSalary          PUT    /api/company/payroll/drivers/{driverId}/base-salary
 *   fetchDriverPayrollPeriod     GET    /api/company/payroll/periods/{period}
 *   calculateDriverPayroll       POST   /api/company/payroll/periods/{period}/calculate
 *   lockDriverPayroll            POST   /api/company/payroll/periods/{period}/lock
 *   unlockDriverPayroll          POST   /api/company/payroll/periods/{period}/unlock
 *   deleteDriverPayrollDraft     DELETE /api/company/payroll/periods/{period}
 *   fetchDriverPayrollStatement  GET    /api/company/payroll/periods/{period}/drivers/{driverId}
 *   setDriverPenalty             PUT    /api/company/payroll/periods/{period}/drivers/{driverId}/penalty
 */
import { createAdapter } from '@/data/adapter'

import type { PayrollPeriodKey } from '../payroll-period'
import { httpCompanyDriverPayrollApi } from './company-driver-payroll-http'
import { mockCompanyDriverPayrollApi } from './company-driver-payroll-mock'
import type {
  DriverPayrollPeriod,
  DriverPayrollRate,
  DriverPayrollRateInput,
  DriverPayrollStatement,
  DriverPenaltyInput,
} from './company-driver-payroll-model'
import type { PayrollGroupApi, PersonBaseSalaryInput } from './payroll-groups'

export type CompanyDriverPayrollApi = PayrollGroupApi<DriverPayrollRate, DriverPayrollRateInput, DriverPayrollPeriod> & {
  fetchStatement(period: PayrollPeriodKey, driverId: string): Promise<DriverPayrollStatement>
  setPenalty(input: DriverPenaltyInput): Promise<DriverPayrollPeriod>
}

const adapter = createAdapter<CompanyDriverPayrollApi>('payroll', {
  mock: mockCompanyDriverPayrollApi,
  http: () => httpCompanyDriverPayrollApi(),
})

// GET /api/company/payroll/settings
export function listDriverPayrollRates() {
  return adapter().listRates()
}

// PUT /api/company/payroll/settings
export function saveDriverPayrollRate(input: DriverPayrollRateInput) {
  return adapter().saveRate(input)
}

// PUT /api/company/payroll/drivers/{driverId}/base-salary
export function setDriverBaseSalary(input: PersonBaseSalaryInput) {
  return adapter().setBaseSalary(input)
}

// GET /api/company/payroll/periods/{period}
export function fetchDriverPayrollPeriod(period: PayrollPeriodKey) {
  return adapter().fetchPeriod(period)
}

// POST /api/company/payroll/periods/{period}/calculate
export function calculateDriverPayroll(period: PayrollPeriodKey) {
  return adapter().calculate(period)
}

// POST /api/company/payroll/periods/{period}/lock
export function lockDriverPayroll(period: PayrollPeriodKey) {
  return adapter().lock(period)
}

// POST /api/company/payroll/periods/{period}/unlock
export function unlockDriverPayroll(period: PayrollPeriodKey) {
  return adapter().unlock(period)
}

// DELETE /api/company/payroll/periods/{period}
export function deleteDriverPayrollDraft(period: PayrollPeriodKey) {
  return adapter().deleteDraft(period)
}

// GET /api/company/payroll/periods/{period}/drivers/{driverId}
export function fetchDriverPayrollStatement(period: PayrollPeriodKey, driverId: string) {
  return adapter().fetchStatement(period, driverId)
}

// PUT /api/company/payroll/periods/{period}/drivers/{driverId}/penalty
export function setDriverPenalty(input: DriverPenaltyInput) {
  return adapter().setPenalty(input)
}
