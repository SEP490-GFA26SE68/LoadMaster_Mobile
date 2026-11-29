import type { PayrollPeriodStatus } from '../payroll-model'
import type { PayrollPeriodKey } from '../payroll-period'

/**
 * Một phiên bản mức lương kho của công ty, áp dụng từ đầu tháng `period` tới khi có phiên bản sau. Công ty không dùng KPI thì cả hai trường
 * KPI là `null`. `periodStatus` là trạng thái kỳ lương của chính tháng đó (`null`: chưa tính); kỳ đã chốt thì phiên bản không sửa được nữa.
 */
export type WarehousePayrollRate = {
  readonly id: string
  readonly period: PayrollPeriodKey
  readonly baseSalaryVnd: number
  readonly rateVndPerKg: number
  readonly kpiTargetKg: number | null
  readonly kpiBonusVnd: number | null
  readonly periodStatus: PayrollPeriodStatus | null
}

/** Mức lương quản lý công ty lưu cho một tháng. */
export type WarehousePayrollRateInput = Pick<WarehousePayrollRate, 'period' | 'baseSalaryVnd' | 'rateVndPerKg' | 'kpiTargetKg' | 'kpiBonusVnd'>

/** Lương cứng riêng của một nhân viên kho, áp dụng từ đầu tháng `period` (máy chủ chỉ nhận từ tháng sau). */
export type WarehouseBaseSalaryInput = {
  readonly workerId: string
  readonly period: PayrollPeriodKey
  readonly baseSalaryVnd: number
}

/** Dòng của một nhân viên kho trong bảng lương kỳ. `kpiAchieved` là `null` khi kỳ không dùng KPI. */
export type WarehousePayrollWorkerRow = {
  readonly workerId: string
  readonly workerName: string
  readonly baseSalaryVnd: number
  readonly loadedPackages: number
  readonly loadedKg: number
  readonly loadedAmountVnd: number
  readonly kpiAchieved: boolean | null
  readonly kpiBonusVnd: number
  readonly totalSalaryVnd: number
}

/** Bảng lương kho của công ty trong một tháng. */
export type WarehousePayrollPeriod = {
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus
  readonly workers: readonly WarehousePayrollWorkerRow[]
}

/** Số cộng của bảng lương kỳ, cộng từ chính các dòng đang hiện. */
export function payrollTotals(workers: readonly WarehousePayrollWorkerRow[]) {
  return {
    workers: workers.length,
    loadedPackages: workers.reduce((sum, row) => sum + row.loadedPackages, 0),
    loadedKg: Math.round(workers.reduce((sum, row) => sum + row.loadedKg, 0) * 100) / 100,
    totalSalaryVnd: workers.reduce((sum, row) => sum + row.totalSalaryVnd, 0),
  }
}
