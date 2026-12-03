import { ApiError } from '@/data/http'

import type { PayrollPeriodKey } from '../payroll-period'
import type { CalculatedWarehousePayroll } from '../warehouse-payroll-model'
import type { CompanyWarehousePayrollApi } from './company-warehouse-payroll-api'
import type { WarehousePayrollPeriod } from './company-warehouse-payroll-model'
import { mockPayrollGroup } from './payroll-group-mock'
import { baseSalaryOf, type PeriodRecord } from './payroll-store'
import { calculateWarehouseDraft, warehousePayrollSession } from './warehouse-payroll-state'

function periodOf(period: PayrollPeriodKey, { status, statements }: PeriodRecord<CalculatedWarehousePayroll>): WarehousePayrollPeriod {
  return {
    period,
    status,
    workers: statements.map((statement) => ({
      workerId: statement.workerId,
      workerName: statement.workerName,
      baseSalaryVnd: statement.baseSalaryVnd,
      loadedPackages: statement.loadedPackages,
      loadedKg: statement.loadedKg,
      loadedAmountVnd: statement.loadedAmountVnd,
      kpiAchieved: statement.kpiAchieved ?? null,
      kpiBonusVnd: statement.kpiBonusVnd ?? 0,
      penaltyVnd: statement.penaltyVnd ?? 0,
      penaltyNote: statement.penaltyNote ?? null,
      totalSalaryVnd: statement.totalSalaryVnd,
    })),
  }
}

/** Kho mẫu của bảng lương kho công ty, theo luật của máy chủ; phiếu nhân viên kho tự xem đọc cùng dữ liệu (`warehouse-payroll-mock.ts`). */
export function mockCompanyWarehousePayrollApi(): CompanyWarehousePayrollApi {
  return {
    ...mockPayrollGroup({
      session: warehousePayrollSession,
      calculateDraft: calculateWarehouseDraft,
      toPeriod: periodOf,
      checkRate: (input) => {
        if (input.kpiTargetKg !== null && input.kpiBonusVnd === null) throw new ApiError('PAYROLL_KPI_BONUS_REQUIRED', { status: 400 })
      },
      lockedRates: 'month',
    }),
    async fetchWorker(period, workerId) {
      const { state, people } = await warehousePayrollSession()
      const record = state.periods.get(period)
      const statement = record?.statements.find((item) => item.workerId === workerId)
      if (record !== undefined && statement !== undefined) return { ...statement, status: record.status }
      const worker = people.find((item) => item.id === workerId)
      if (worker === undefined) throw new ApiError('USER_NOT_FOUND', { status: 404 })
      return {
        calculated: false,
        period,
        status: record?.status ?? null,
        workerId,
        workerName: worker.fullName,
        baseSalaryVnd: baseSalaryOf(state, workerId, period),
      }
    },
  }
}
