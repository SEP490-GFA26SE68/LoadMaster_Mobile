/**
 * Hàm → endpoint backend (quản lý công ty); mỗi nguồn là một adapter (`company-dispatcher-payroll-mock.ts` kho mẫu,
 * `company-dispatcher-payroll-http.ts` backend).
 *   listDispatcherPayrollRates       GET    /api/company/dispatcher-payroll/settings
 *   saveDispatcherPayrollRate        PUT    /api/company/dispatcher-payroll/settings
 *   setDispatcherBaseSalary          PUT    /api/company/dispatcher-payroll/dispatchers/{dispatcherId}/base-salary
 *   fetchDispatcherPayrollPeriod     GET    /api/company/dispatcher-payroll/periods/{period}
 *   calculateDispatcherPayroll       POST   /api/company/dispatcher-payroll/periods/{period}/calculate
 *   lockDispatcherPayroll            POST   /api/company/dispatcher-payroll/periods/{period}/lock
 *   unlockDispatcherPayroll          POST   /api/company/dispatcher-payroll/periods/{period}/unlock
 *   deleteDispatcherPayrollDraft     DELETE /api/company/dispatcher-payroll/periods/{period}
 *   fetchDispatcherPayrollStatement  GET    /api/company/dispatcher-payroll/periods/{period}/dispatchers/{dispatcherId}
 *   updateDispatcherLine             PUT    /api/company/dispatcher-payroll/periods/{period}/dispatchers/{dispatcherId}
 */
import { createAdapter } from '@/data/adapter'

import type { PayrollPeriodKey } from '../payroll-period'
import { httpCompanyDispatcherPayrollApi } from './company-dispatcher-payroll-http'
import { mockCompanyDispatcherPayrollApi } from './company-dispatcher-payroll-mock'
import type {
  DispatcherLineInput,
  DispatcherPayrollPeriod,
  DispatcherPayrollRate,
  DispatcherPayrollRateInput,
  DispatcherPayrollStatement,
} from './company-dispatcher-payroll-model'
import type { PayrollGroupApi, PersonBaseSalaryInput } from './payroll-groups'

export type CompanyDispatcherPayrollApi = PayrollGroupApi<DispatcherPayrollRate, DispatcherPayrollRateInput, DispatcherPayrollPeriod> & {
  fetchStatement(period: PayrollPeriodKey, dispatcherId: string): Promise<DispatcherPayrollStatement>
  updateLine(input: DispatcherLineInput): Promise<DispatcherPayrollPeriod>
}

const adapter = createAdapter<CompanyDispatcherPayrollApi>('payroll', {
  mock: mockCompanyDispatcherPayrollApi,
  http: () => httpCompanyDispatcherPayrollApi(),
})

// GET /api/company/dispatcher-payroll/settings
export function listDispatcherPayrollRates() {
  return adapter().listRates()
}

// PUT /api/company/dispatcher-payroll/settings
export function saveDispatcherPayrollRate(input: DispatcherPayrollRateInput) {
  return adapter().saveRate(input)
}

// PUT /api/company/dispatcher-payroll/dispatchers/{dispatcherId}/base-salary
export function setDispatcherBaseSalary(input: PersonBaseSalaryInput) {
  return adapter().setBaseSalary(input)
}

// GET /api/company/dispatcher-payroll/periods/{period}
export function fetchDispatcherPayrollPeriod(period: PayrollPeriodKey) {
  return adapter().fetchPeriod(period)
}

// POST /api/company/dispatcher-payroll/periods/{period}/calculate
export function calculateDispatcherPayroll(period: PayrollPeriodKey) {
  return adapter().calculate(period)
}

// POST /api/company/dispatcher-payroll/periods/{period}/lock
export function lockDispatcherPayroll(period: PayrollPeriodKey) {
  return adapter().lock(period)
}

// POST /api/company/dispatcher-payroll/periods/{period}/unlock
export function unlockDispatcherPayroll(period: PayrollPeriodKey) {
  return adapter().unlock(period)
}

// DELETE /api/company/dispatcher-payroll/periods/{period}
export function deleteDispatcherPayrollDraft(period: PayrollPeriodKey) {
  return adapter().deleteDraft(period)
}

// GET /api/company/dispatcher-payroll/periods/{period}/dispatchers/{dispatcherId}
export function fetchDispatcherPayrollStatement(period: PayrollPeriodKey, dispatcherId: string) {
  return adapter().fetchStatement(period, dispatcherId)
}

// PUT /api/company/dispatcher-payroll/periods/{period}/dispatchers/{dispatcherId}
export function updateDispatcherLine(input: DispatcherLineInput) {
  return adapter().updateLine(input)
}
