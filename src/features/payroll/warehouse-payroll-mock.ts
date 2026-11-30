import { baseSalaryOf } from './company/payroll-store'
import { warehousePayrollSession } from './company/warehouse-payroll-state'
import type { PayrollPeriodKey } from './payroll-period'
import type { WarehousePayrollStatement } from './warehouse-payroll-model'

/**
 * Kho mẫu của phiếu lương kho, đọc cùng bảng lương mà quản lý công ty tính và chốt (`company/warehouse-payroll-state.ts`), theo luật của máy
 * chủ: kỳ đã chốt mới có đủ số và chuyến, kỳ chưa chốt hay chưa tính chỉ có lương cứng của tháng.
 */
export async function mockWarehousePayroll(period: PayrollPeriodKey): Promise<WarehousePayrollStatement> {
  const { viewer, state } = await warehousePayrollSession()
  const record = state.periods.get(period)
  const locked = record?.status === 'LOCKED'
  const statement = locked ? record.statements.find((item) => item.workerId === viewer.id) : undefined
  if (statement !== undefined) return { ...statement, status: 'LOCKED' }
  return {
    calculated: false,
    period,
    status: record?.status ?? null,
    workerId: viewer.id,
    workerName: viewer.fullName,
    baseSalaryVnd: locked ? null : baseSalaryOf(state, viewer.id, period),
  }
}
