import type { CalculatedPayrollStatement, PayrollPeriodStatus, PayrollTripLine, UncalculatedPayrollStatement } from '../payroll-model'
import type { PayrollPeriodKey } from '../payroll-period'
import type { PayrollRateVersion } from './payroll-groups'

/** Mức lương tài xế của công ty. Công ty không dùng KPI thì cả hai trường KPI là `null`. */
export type DriverPayrollRate = PayrollRateVersion & {
  /** Cước thu khách theo kg; hoa hồng tài xế = kg × cước × % hoa hồng. */
  readonly rateVndPerKg: number
  readonly commissionPercent: number
  readonly handlingFeeVndPerKg: number
  /** % phí bốc dỡ tài xế hưởng. */
  readonly handlingDriverPercent: number
  readonly kpiTargetKg: number | null
  readonly kpiBonusVnd: number | null
}

/** Mức lương quản lý công ty lưu cho một tháng. */
export type DriverPayrollRateInput = Omit<DriverPayrollRate, 'id' | 'periodStatus'>

/** Dòng của một tài xế trong bảng lương kỳ. */
export type DriverPayrollRow = {
  readonly driverId: string
  readonly driverName: string
  readonly baseSalaryVnd: number
  readonly totalKg: number
  readonly kgAmountVnd: number
  readonly handlingAmountVnd: number
  readonly kpiAchieved: boolean
  readonly kpiAmountVnd: number
  /** Tiền phạt quản lý nhập tay trong tháng, đã trừ vào tổng (0: không phạt). */
  readonly penaltyVnd: number
  readonly penaltyNote: string | null
  readonly totalSalaryVnd: number
}

export type DriverPayrollPeriod = {
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus
  readonly drivers: readonly DriverPayrollRow[]
}

/** Một chuyến trong phiếu lương tài xế: kg của phương án, phần chia và kg tính cho tài xế. */
export type DriverPayrollTrip = PayrollTripLine & {
  readonly planKg: number
  readonly sharePercent: number
}

export type CalculatedDriverPayroll = Omit<CalculatedPayrollStatement, 'trips'> & { readonly trips: readonly DriverPayrollTrip[] }

export type DriverPayrollStatement = CalculatedDriverPayroll | UncalculatedPayrollStatement

/** Phạt tài xế trong bảng lương nháp; 0 là bỏ phạt, khi đó không có lý do. */
export type DriverPenaltyInput = {
  readonly driverId: string
  readonly period: PayrollPeriodKey
  readonly penaltyVnd: number
  readonly note: string | null
}

/** Số cộng của bảng lương kỳ, cộng từ chính các dòng đang hiện. */
export function driverPayrollTotals(drivers: readonly DriverPayrollRow[]) {
  return {
    people: drivers.length,
    totalKg: Math.round(drivers.reduce((sum, row) => sum + row.totalKg, 0) * 100) / 100,
    kgAmountVnd: drivers.reduce((sum, row) => sum + row.kgAmountVnd, 0),
    totalSalaryVnd: drivers.reduce((sum, row) => sum + row.totalSalaryVnd, 0),
  }
}
