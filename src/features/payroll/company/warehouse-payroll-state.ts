import { getMockDb } from '@/data/mock-db'
import { MockDbError, type MockDb } from '@/lib/mock-db'
import type { User } from '@/types/user'

import type { PayrollPeriodStatus } from '../payroll-model'
import { comparePayrollPeriod, currentPayrollPeriod, shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { CalculatedWarehousePayroll, WarehousePayrollTripLine } from '../warehouse-payroll-model'
import type { WarehouseBaseSalaryInput, WarehousePayrollRateInput } from './company-warehouse-payroll-model'
import { LOAD_SEEDS, PAYROLL_SEED_COMPANY, PERIOD_SEEDS, SEED_RATE, SEED_RATE_OFFSET } from './warehouse-payroll-seeds'

type RateRecord = WarehousePayrollRateInput & { readonly id: string }

export type PeriodRecord = {
  status: PayrollPeriodStatus
  statements: readonly CalculatedWarehousePayroll[]
}

/** Bảng lương kho của một công ty trong kho mẫu. */
export type WarehousePayrollState = {
  readonly rates: RateRecord[]
  readonly baseSalaries: WarehouseBaseSalaryInput[]
  readonly periods: Map<PayrollPeriodKey, PeriodRecord>
  /** Chuyến đã xếp theo `mã người|kỳ`. */
  readonly loads: ReadonlyMap<string, readonly WarehousePayrollTripLine[]>
}

const states = new WeakMap<MockDb, Map<string, WarehousePayrollState>>()

/** Phiên bản mới nhất có hiệu lực ở kỳ `period`. */
function inForce<T extends { readonly period: PayrollPeriodKey }>(versions: readonly T[], period: PayrollPeriodKey): T | undefined {
  return versions
    .filter((version) => comparePayrollPeriod(version.period, period) <= 0)
    .sort((a, b) => comparePayrollPeriod(b.period, a.period))[0]
}

/** Lương cứng của một người trong kỳ: mức riêng không bao giờ thấp hơn mức chung. `null`: công ty chưa có mức lương cho kỳ. */
export function baseSalaryOf(state: WarehousePayrollState, workerId: string, period: PayrollPeriodKey): number | null {
  const rate = inForce(state.rates, period)
  if (rate === undefined) return null
  const ownVersions = state.baseSalaries.filter((item) => item.workerId === workerId)
  return Math.max(rate.baseSalaryVnd, inForce(ownVersions, period)?.baseSalaryVnd ?? 0)
}

function statementOf(state: WarehousePayrollState, rate: RateRecord, worker: User, period: PayrollPeriodKey): CalculatedWarehousePayroll {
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
export function calculateDraft(state: WarehousePayrollState, workers: readonly User[], period: PayrollPeriodKey): PeriodRecord | null {
  const rate = inForce(state.rates, period)
  if (rate === undefined) return null
  const record: PeriodRecord = { status: 'DRAFT', statements: workers.map((worker) => statementOf(state, rate, worker, period)) }
  state.periods.set(period, record)
  return record
}

/** Mức lương đổi từ `from`: các bản nháp từ tháng đó tính lại, kỳ đã chốt giữ nguyên. */
export function recalculateDrafts(state: WarehousePayrollState, workers: readonly User[], from: PayrollPeriodKey): void {
  for (const [period, record] of [...state.periods]) {
    if (record.status === 'DRAFT' && comparePayrollPeriod(period, from) >= 0) calculateDraft(state, workers, period)
  }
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
    const record = calculateDraft(state, workers, shiftPayrollPeriod(current, seed.offset))
    if (record !== null) record.status = seed.status
  }
  return state
}

export type WarehousePayrollSession = {
  readonly viewer: User
  readonly state: WarehousePayrollState
  /** Nhân viên kho đang hoạt động của công ty. */
  readonly workers: readonly User[]
}

/** Bảng lương kho của công ty người đang đăng nhập; tạo từ dữ liệu mẫu ở lần đọc đầu và sống cùng kho mẫu. */
export async function warehousePayrollSession(): Promise<WarehousePayrollSession> {
  const db = getMockDb()
  const viewer = db.sessionUser()
  if (!viewer) throw new MockDbError('NOT_SIGNED_IN', {})
  const companyId = viewer.companyId ?? ''
  const users = await db.listUsers()
  const workers = users.filter((user) => user.role === 'warehouse' && user.status === 'active' && user.companyId === companyId)
  const companies = states.get(db) ?? new Map<string, WarehousePayrollState>()
  states.set(db, companies)
  let state = companies.get(companyId)
  if (state === undefined) {
    state = companyId === PAYROLL_SEED_COMPANY ? seedState(workers) : { rates: [], baseSalaries: [], periods: new Map(), loads: new Map() }
    companies.set(companyId, state)
  }
  return { viewer, state, workers }
}
