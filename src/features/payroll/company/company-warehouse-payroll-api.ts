/**
 * Hàm → endpoint backend (quản lý công ty); mỗi nguồn là một adapter (`company-warehouse-payroll-mock.ts` kho mẫu,
 * `company-warehouse-payroll-http.ts` backend).
 *   listWarehousePayrollRates      GET    /api/company/warehouse-payroll/settings
 *   saveWarehousePayrollRate       PUT    /api/company/warehouse-payroll/settings
 *   setWarehouseBaseSalary         PUT    /api/company/warehouse-payroll/workers/{workerId}/base-salary
 *   fetchWarehousePayrollPeriod    GET    /api/company/warehouse-payroll/periods/{period}
 *   calculateWarehousePayroll      POST   /api/company/warehouse-payroll/periods/{period}/calculate
 *   lockWarehousePayroll           POST   /api/company/warehouse-payroll/periods/{period}/lock
 *   unlockWarehousePayroll         POST   /api/company/warehouse-payroll/periods/{period}/unlock
 *   deleteWarehousePayrollDraft    DELETE /api/company/warehouse-payroll/periods/{period}
 *   fetchWarehousePayrollWorker    GET    /api/company/warehouse-payroll/periods/{period}/workers/{workerId}
 */
import { createAdapter } from '@/data/adapter'

import type { PayrollPeriodKey } from '../payroll-period'
import type { WarehousePayrollStatement } from '../warehouse-payroll-model'
import { httpCompanyWarehousePayrollApi } from './company-warehouse-payroll-http'
import { mockCompanyWarehousePayrollApi } from './company-warehouse-payroll-mock'
import type { WarehouseBaseSalaryInput, WarehousePayrollPeriod, WarehousePayrollRate, WarehousePayrollRateInput } from './company-warehouse-payroll-model'

export type CompanyWarehousePayrollApi = {
  listRates(): Promise<readonly WarehousePayrollRate[]>
  saveRate(input: WarehousePayrollRateInput): Promise<WarehousePayrollRate>
  setBaseSalary(input: WarehouseBaseSalaryInput): Promise<void>
  fetchPeriod(period: PayrollPeriodKey): Promise<WarehousePayrollPeriod | null>
  calculate(period: PayrollPeriodKey): Promise<WarehousePayrollPeriod>
  lock(period: PayrollPeriodKey): Promise<WarehousePayrollPeriod>
  unlock(period: PayrollPeriodKey): Promise<WarehousePayrollPeriod>
  deleteDraft(period: PayrollPeriodKey): Promise<void>
  fetchWorker(period: PayrollPeriodKey, workerId: string): Promise<WarehousePayrollStatement>
}

const adapter = createAdapter<CompanyWarehousePayrollApi>('payroll', {
  mock: mockCompanyWarehousePayrollApi,
  http: () => httpCompanyWarehousePayrollApi(),
})

// GET /api/company/warehouse-payroll/settings
export function listWarehousePayrollRates() {
  return adapter().listRates()
}

// PUT /api/company/warehouse-payroll/settings
export function saveWarehousePayrollRate(input: WarehousePayrollRateInput) {
  return adapter().saveRate(input)
}

// PUT /api/company/warehouse-payroll/workers/{workerId}/base-salary
export function setWarehouseBaseSalary(input: WarehouseBaseSalaryInput) {
  return adapter().setBaseSalary(input)
}

// GET /api/company/warehouse-payroll/periods/{period}
export function fetchWarehousePayrollPeriod(period: PayrollPeriodKey) {
  return adapter().fetchPeriod(period)
}

// POST /api/company/warehouse-payroll/periods/{period}/calculate
export function calculateWarehousePayroll(period: PayrollPeriodKey) {
  return adapter().calculate(period)
}

// POST /api/company/warehouse-payroll/periods/{period}/lock
export function lockWarehousePayroll(period: PayrollPeriodKey) {
  return adapter().lock(period)
}

// POST /api/company/warehouse-payroll/periods/{period}/unlock
export function unlockWarehousePayroll(period: PayrollPeriodKey) {
  return adapter().unlock(period)
}

// DELETE /api/company/warehouse-payroll/periods/{period}
export function deleteWarehousePayrollDraft(period: PayrollPeriodKey) {
  return adapter().deleteDraft(period)
}

// GET /api/company/warehouse-payroll/periods/{period}/workers/{workerId}
export function fetchWarehousePayrollWorker(period: PayrollPeriodKey, workerId: string) {
  return adapter().fetchWorker(period, workerId)
}
