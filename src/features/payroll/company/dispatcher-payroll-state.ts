import type { User } from '@/types/user'

import { currentPayrollPeriod, shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import { daysInPeriod, type CalculatedDispatcherPayroll, type DispatcherPayrollRateInput } from './company-dispatcher-payroll-model'
import { baseSalaryOf, createPayrollStore, inForce, type PayrollState, type PeriodRecord } from './payroll-store'

/** Bảng lương điều phối của một công ty trong kho mẫu. */
export type DispatcherPayrollState = PayrollState<DispatcherPayrollRateInput, CalculatedDispatcherPayroll>

/** Số quản lý chấm cho một người trong kỳ. */
export type DispatcherScore = { readonly overtimeDays: number; readonly kpiAmountVnd: number }

const SEED_RATE: Omit<DispatcherPayrollRateInput, 'period'> = {
  baseSalaryVnd: 9_000_000,
  overtimeVndPerHour: 60_000,
  overtimeHoursPerDay: 2,
  overtimeDaysPerMonth: 4,
  kpiAmountVnd: 1_000_000,
}

/** Tháng trước đã chốt và đã chấm cho `US-0001`, tháng này là bản nháp vừa tính. */
const SEED_SCORE = { dispatcherId: 'US-0001', overtimeDays: 6, kpiAmountVnd: SEED_RATE.kpiAmountVnd }

/** Dòng của một người theo mức lương và số đã chấm: tăng ca = đ/giờ × giờ/ngày × số ngày. */
export function scoredStatement(
  statement: Omit<CalculatedDispatcherPayroll, 'overtimeDays' | 'overtimeAmountVnd' | 'kpiAmountVnd' | 'totalSalaryVnd'>,
  { overtimeDays, kpiAmountVnd }: DispatcherScore,
): CalculatedDispatcherPayroll {
  const overtimeAmountVnd = Math.round(statement.overtimeVndPerHour * statement.overtimeHoursPerDay * overtimeDays)
  const penaltyVnd = statement.penaltyVnd ?? 0
  return {
    ...statement,
    overtimeDays,
    overtimeAmountVnd,
    kpiAmountVnd,
    penaltyVnd,
    penaltyNote: statement.penaltyNote ?? null,
    totalSalaryVnd: Math.max(0, statement.baseSalaryVnd + overtimeAmountVnd + kpiAmountVnd - penaltyVnd),
  }
}

/**
 * Tính bản nháp của kỳ cho mọi điều phối viên đang hoạt động: dòng đã có giữ số ngày tăng ca và kết quả KPI, dòng mới lấy số ngày mặc định
 * của mức lương và chưa đạt KPI. `null` khi chưa có mức lương.
 */
export function calculateDispatcherDraft(
  state: DispatcherPayrollState,
  dispatchers: readonly User[],
  period: PayrollPeriodKey,
): PeriodRecord<CalculatedDispatcherPayroll> | null {
  const rate = inForce(state.rates, period)
  if (rate === undefined) return null
  const before = state.periods.get(period)?.statements ?? []
  const statements = dispatchers.map((dispatcher) => {
    const scored = before.find((item) => item.dispatcherId === dispatcher.id)
    return scoredStatement(
      {
        calculated: true,
        period,
        status: 'DRAFT',
        dispatcherId: dispatcher.id,
        dispatcherName: dispatcher.fullName,
        baseSalaryVnd: baseSalaryOf(state, dispatcher.id, period) ?? rate.baseSalaryVnd,
        overtimeVndPerHour: rate.overtimeVndPerHour,
        overtimeHoursPerDay: rate.overtimeHoursPerDay,
        penaltyVnd: scored?.penaltyVnd ?? 0,
        penaltyNote: scored?.penaltyNote ?? null,
      },
      {
        overtimeDays: scored?.overtimeDays ?? Math.min(rate.overtimeDaysPerMonth, daysInPeriod(period)),
        kpiAmountVnd: (scored?.kpiAmountVnd ?? 0) > 0 ? rate.kpiAmountVnd : 0,
      },
    )
  })
  const record: PeriodRecord<CalculatedDispatcherPayroll> = { status: 'DRAFT', statements }
  state.periods.set(period, record)
  return record
}

/** Chốt một tháng thì tháng khác đang chốt về bản nháp: công ty chỉ giữ một tháng lương điều phối đã chốt. */
export function unlockOthers(state: DispatcherPayrollState, locking: PayrollPeriodKey): void {
  for (const [period, record] of state.periods) if (period !== locking) record.status = 'DRAFT'
}

function seedState(dispatchers: readonly User[]): DispatcherPayrollState {
  const current = currentPayrollPeriod()
  const previous = shiftPayrollPeriod(current, -1)
  const state: DispatcherPayrollState = {
    rates: [{ id: 'RATE-1', period: shiftPayrollPeriod(current, -6), ...SEED_RATE }],
    baseSalaries: [],
    periods: new Map(),
  }
  const locked = calculateDispatcherDraft(state, dispatchers, previous)
  if (locked !== null) {
    locked.status = 'LOCKED'
    locked.statements = locked.statements.map((item) => (item.dispatcherId === SEED_SCORE.dispatcherId ? scoredStatement(item, SEED_SCORE) : item))
  }
  calculateDispatcherDraft(state, dispatchers, current)
  return state
}

/** Bảng lương điều phối của công ty người đang đăng nhập. */
export const dispatcherPayrollSession = createPayrollStore<DispatcherPayrollState>('dispatcher', {
  seed: seedState,
  empty: () => ({ rates: [], baseSalaries: [], periods: new Map() }),
})
