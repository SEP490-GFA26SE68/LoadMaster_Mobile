import type { PayrollPeriodStatus } from '../payroll-model'
import { comparePayrollPeriod, parsePayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { PayrollRateVersion } from './payroll-groups'

/** Mức lương điều phối viên của công ty: tăng ca = đ/giờ × giờ/ngày × số ngày; `kpiAmountVnd` là tiền KPI khi đạt (0: không dùng KPI). */
export type DispatcherPayrollRate = PayrollRateVersion & {
  readonly overtimeVndPerHour: number
  readonly overtimeHoursPerDay: number
  /** Số ngày tăng ca mặc định của một dòng mới. */
  readonly overtimeDaysPerMonth: number
  readonly kpiAmountVnd: number
}

/** Mức lương quản lý công ty lưu cho một tháng. */
export type DispatcherPayrollRateInput = Omit<DispatcherPayrollRate, 'id' | 'periodStatus'>

/** Dòng của một điều phối viên trong bảng lương kỳ. `kpiAmountVnd` lớn hơn 0 là đạt KPI. */
export type DispatcherPayrollRow = {
  readonly dispatcherId: string
  readonly dispatcherName: string
  readonly baseSalaryVnd: number
  readonly overtimeDays: number
  readonly overtimeAmountVnd: number
  readonly kpiAmountVnd: number
  readonly penaltyVnd: number
  readonly penaltyNote: string | null
  readonly totalSalaryVnd: number
}

export type DispatcherPayrollPeriod = {
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus
  /** Tiền KPI khi đạt của mức lương kỳ này. */
  readonly kpiAmountVnd: number
  readonly dispatchers: readonly DispatcherPayrollRow[]
}

export type CalculatedDispatcherPayroll = DispatcherPayrollRow & {
  readonly calculated: true
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus
  readonly overtimeVndPerHour: number
  readonly overtimeHoursPerDay: number
}

export type UncalculatedDispatcherPayroll = {
  readonly calculated: false
  readonly period: PayrollPeriodKey
  readonly status: PayrollPeriodStatus | null
  readonly dispatcherId: string
  readonly dispatcherName: string | null
}

export type DispatcherPayrollStatement = CalculatedDispatcherPayroll | UncalculatedDispatcherPayroll

/** Số ngày tăng ca và KPI quản lý chấm cho một người trong kỳ; `kpiAmountVnd` là tiền KPI của mức lương khi đạt, 0 khi chưa đạt. */
export type DispatcherLineInput = {
  readonly dispatcherId: string
  readonly period: PayrollPeriodKey
  readonly overtimeDays: number
  readonly kpiAmountVnd: number
}

export function dispatcherPayrollTotals(dispatchers: readonly DispatcherPayrollRow[]) {
  return {
    people: dispatchers.length,
    overtimeAmountVnd: dispatchers.reduce((sum, row) => sum + row.overtimeAmountVnd, 0),
    kpiAmountVnd: dispatchers.reduce((sum, row) => sum + row.kpiAmountVnd, 0),
    totalSalaryVnd: dispatchers.reduce((sum, row) => sum + row.totalSalaryVnd, 0),
  }
}

/** Tiền KPI khi đạt của một kỳ: số máy chủ trả ở kỳ, không có thì theo phiên bản mức lương đang áp dụng của kỳ đó. */
export function kpiBonusOf(period: PayrollPeriodKey, rates: readonly DispatcherPayrollRate[], periodKpiVnd: number): number {
  if (periodKpiVnd > 0) return periodKpiVnd
  const applicable = rates
    .filter((rate) => comparePayrollPeriod(rate.period, period) <= 0)
    .sort((a, b) => comparePayrollPeriod(b.period, a.period))[0]
  return applicable?.kpiAmountVnd ?? 0
}

/** Số ngày của tháng lương: trần của số ngày tăng ca. */
export function daysInPeriod(period: PayrollPeriodKey): number {
  const parsed = parsePayrollPeriod(period)
  if (parsed === null) throw new Error(`Invalid payroll period: ${period}`)
  return new Date(Date.UTC(parsed.year, parsed.month, 0)).getUTCDate()
}
