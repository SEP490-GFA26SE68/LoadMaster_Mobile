import type { PayrollPeriodStatus } from '../payroll-model'
import type { PayrollPeriodKey } from '../payroll-period'

/** Ba nhóm lương của công ty, theo thứ tự tab của web. */
export const PAYROLL_GROUPS = ['driver', 'dispatcher', 'warehouse'] as const

export type PayrollGroup = (typeof PAYROLL_GROUPS)[number]

export function isPayrollGroup(value: unknown): value is PayrollGroup {
  return PAYROLL_GROUPS.some((group) => group === value)
}

/**
 * Phần chung của một phiên bản mức lương: áp dụng từ đầu tháng `period` tới khi có phiên bản sau. `periodStatus` là trạng thái kỳ lương của
 * chính tháng đó (`null`: chưa tính).
 */
export type PayrollRateVersion = {
  readonly id: string
  readonly period: PayrollPeriodKey
  readonly baseSalaryVnd: number
  readonly periodStatus: PayrollPeriodStatus | null
}

/** Lương cứng riêng của một người, áp dụng từ đầu tháng `period` (máy chủ chỉ nhận từ tháng sau). */
export type PersonBaseSalaryInput = {
  readonly personId: string
  readonly period: PayrollPeriodKey
  readonly baseSalaryVnd: number
}

/** Phần API giống nhau của ba nhóm: mức lương theo phiên bản, lương cứng riêng và vòng đời của một kỳ. */
export type PayrollGroupApi<Rate, RateInput, Period> = {
  listRates(): Promise<readonly Rate[]>
  saveRate(input: RateInput): Promise<Rate>
  setBaseSalary(input: PersonBaseSalaryInput): Promise<void>
  /** `null`: kỳ chưa tính. */
  fetchPeriod(period: PayrollPeriodKey): Promise<Period | null>
  calculate(period: PayrollPeriodKey): Promise<Period>
  lock(period: PayrollPeriodKey): Promise<Period>
  unlock(period: PayrollPeriodKey): Promise<Period>
  deleteDraft(period: PayrollPeriodKey): Promise<void>
}
