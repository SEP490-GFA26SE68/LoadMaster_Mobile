import type { User } from '@/types/user'

import { currentPayrollPeriod, shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { CalculatedWarehousePayroll, WarehousePayrollTripLine } from '../warehouse-payroll-model'
import type { WarehousePayrollRateInput } from './company-warehouse-payroll-model'
import { baseSalaryOf, createPayrollStore, inForce, type PayrollState, type PeriodRecord } from './payroll-store'
import { LOAD_SEEDS, PERIOD_SEEDS, SEED_RATE, SEED_RATE_OFFSET } from './warehouse-payroll-seeds'

/** Bảng lương kho của một công ty trong kho mẫu. */
export type WarehousePayrollState = PayrollState<WarehousePayrollRateInput, CalculatedWarehousePayroll> & {
  /** Chuyến đã xếp theo `mã người|kỳ`. */
  readonly loads: ReadonlyMap<string, readonly WarehousePayrollTripLine[]>
}

function statementOf(
  state: WarehousePayrollState,
  rate: WarehousePayrollRateInput,
  worker: User,
  period: PayrollPeriodKey,
): CalculatedWarehousePayroll {
  const trips = state.loads.get(`${worker.id}|${period}`) ?? []
  const loadedKg = Math.round(trips.reduce((sum, line) => sum + line.loadedKg, 0) * 100) / 100
  const loadedAmountVnd = Math.round(loadedKg * rate.rateVndPerKg)
  const kpi = rate.kpiTargetKg === null ? {} : { kpiTargetKg: rate.kpiTargetKg, kpiAchieved: loadedKg >= rate.kpiTargetKg }
  const kpiBonusVnd = kpi.kpiAchieved === true ? (rate.kpiBonusVnd ?? 0) : 0
  const baseSalaryVnd = baseSalaryOf(state, worker.id, period) ?? rate.baseSalaryVnd
  return {
    calculated: true,
    period,
    status: 'DRAFT',
    workerId: worker.id,
    workerName: worker.fullName,
    baseSalaryVnd,
    loadedPackages: trips.reduce((sum, line) => sum + line.loadedPackages, 0),
    loadedKg,
    rateVndPerKg: rate.rateVndPerKg,
    loadedAmountVnd,
    ...kpi,
    kpiBonusVnd,
    totalSalaryVnd: baseSalaryVnd + loadedAmountVnd + kpiBonusVnd,
    trips,
  }
}

/** Tính bản nháp của kỳ cho mọi nhân viên kho đang hoạt động; `null` khi chưa có mức lương. */
export function calculateWarehouseDraft(
  state: WarehousePayrollState,
  workers: readonly User[],
  period: PayrollPeriodKey,
): PeriodRecord<CalculatedWarehousePayroll> | null {
  const rate = inForce(state.rates, period)
  if (rate === undefined) return null
  const record: PeriodRecord<CalculatedWarehousePayroll> = {
    status: 'DRAFT',
    statements: workers.map((worker) => statementOf(state, rate, worker, period)),
  }
  state.periods.set(period, record)
  return record
}

function seedState(workers: readonly User[]): WarehousePayrollState {
  const current = currentPayrollPeriod()
  const loads = LOAD_SEEDS.map((seed) => {
    const period = shiftPayrollPeriod(current, seed.offset)
    const lines = seed.lines.map((line) => ({
      tripId: line.code,
      tripCode: line.code,
      loadedDate: `${period}-${String(line.day).padStart(2, '0')}`,
      loadedPackages: line.packages,
      loadedKg: line.kg,
    }))
    return [`${seed.workerId}|${period}`, lines] as const
  })
  const state: WarehousePayrollState = {
    rates: [{ id: 'RATE-1', period: shiftPayrollPeriod(current, SEED_RATE_OFFSET), ...SEED_RATE }],
    baseSalaries: [],
    periods: new Map(),
    loads: new Map(loads),
  }
  for (const seed of PERIOD_SEEDS) {
    const record = calculateWarehouseDraft(state, workers, shiftPayrollPeriod(current, seed.offset))
    if (record !== null) record.status = seed.status
  }
  return state
}

/** Bảng lương kho của công ty người đang đăng nhập. */
export const warehousePayrollSession = createPayrollStore<WarehousePayrollState>('warehouse', {
  seed: seedState,
  empty: () => ({ rates: [], baseSalaries: [], periods: new Map(), loads: new Map() }),
})
