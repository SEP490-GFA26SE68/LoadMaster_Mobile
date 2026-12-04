import type { User } from '@/types/user'

import { currentPayrollPeriod, shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { CalculatedDriverPayroll, DriverPayrollRateInput, DriverPayrollTrip } from './company-driver-payroll-model'
import { DRIVER_PERIOD_SEEDS, DRIVER_RATE, DRIVER_RATE_OFFSET, DRIVER_TRIP_SEEDS, type DriverTripSeed } from './driver-payroll-seeds'
import { baseSalaryOf, createPayrollStore, inForce, type PayrollState, type PeriodRecord } from './payroll-store'

/** Bảng lương tài xế của một công ty trong kho mẫu. */
export type DriverPayrollState = PayrollState<DriverPayrollRateInput, CalculatedDriverPayroll> & {
  /** Chuyến đã giao theo `mã người|kỳ`; mỗi chuyến một tài xế. */
  readonly trips: ReadonlyMap<string, readonly DriverTripSeed[]>
}

type Penalty = { readonly penaltyVnd: number; readonly penaltyNote: string | null }

function tripOf(rate: DriverPayrollRateInput, { code, kg }: DriverTripSeed): DriverPayrollTrip {
  const kgAmountVnd = Math.round((kg * rate.rateVndPerKg * rate.commissionPercent) / 100)
  const handlingAmountVnd = Math.round((kg * rate.handlingFeeVndPerKg * rate.handlingDriverPercent) / 100)
  return {
    tripId: code,
    tripCode: code,
    metricBasis: 'plan',
    planKg: kg,
    sharePercent: 100,
    allocatedKg: kg,
    kgAmountVnd,
    ...(handlingAmountVnd === 0 ? {} : { handlingAmountVnd }),
    totalAmountVnd: kgAmountVnd + handlingAmountVnd,
  }
}

function statementOf(
  state: DriverPayrollState,
  rate: DriverPayrollRateInput,
  driver: Pick<User, 'id' | 'fullName'>,
  period: PayrollPeriodKey,
): CalculatedDriverPayroll {
  const trips = (state.trips.get(`${driver.id}|${period}`) ?? []).map((seed) => tripOf(rate, seed))
  const totalKg = Math.round(trips.reduce((sum, trip) => sum + trip.allocatedKg, 0) * 100) / 100
  const kgAmountVnd = trips.reduce((sum, trip) => sum + trip.kgAmountVnd, 0)
  const handlingAmountVnd = trips.reduce((sum, trip) => sum + (trip.handlingAmountVnd ?? 0), 0)
  const kpiAchieved = rate.kpiTargetKg !== null && totalKg >= rate.kpiTargetKg
  const kpiBonusVnd = kpiAchieved ? (rate.kpiBonusVnd ?? 0) : 0
  const baseSalaryVnd = baseSalaryOf(state, driver.id, period) ?? rate.baseSalaryVnd
  return {
    calculated: true,
    period,
    status: 'DRAFT',
    driverId: driver.id,
    driverName: driver.fullName,
    baseSalaryVnd,
    totalKg,
    rateVndPerKg: rate.rateVndPerKg,
    commissionPercent: rate.commissionPercent,
    kgAmountVnd,
    ...(rate.kpiTargetKg === null ? {} : { kpiTargetKg: rate.kpiTargetKg, kpiAchieved, kpiBonusVnd }),
    ...(rate.handlingFeeVndPerKg === 0
      ? {}
      : { handlingFeeVndPerKg: rate.handlingFeeVndPerKg, handlingDriverPercent: rate.handlingDriverPercent, handlingAmountVnd }),
    totalSalaryVnd: baseSalaryVnd + kgAmountVnd + handlingAmountVnd + kpiBonusVnd,
    trips,
  }
}

/** Trừ tiền phạt vào phiếu chưa phạt; tổng không âm. */
function withPenalty(statement: CalculatedDriverPayroll, { penaltyVnd, penaltyNote }: Penalty): CalculatedDriverPayroll {
  if (penaltyVnd === 0) return statement
  return {
    ...statement,
    penaltyVnd,
    ...(penaltyNote === null ? {} : { penaltyNote }),
    totalSalaryVnd: Math.max(0, statement.totalSalaryVnd - penaltyVnd),
  }
}

export const penaltyOf = (statement: CalculatedDriverPayroll | undefined): Penalty => ({
  penaltyVnd: statement?.penaltyVnd ?? 0,
  penaltyNote: statement?.penaltyNote ?? null,
})

/** Tổng các khoản cộng của phiếu, trước khi trừ phạt. */
export const grossOf = (statement: CalculatedDriverPayroll) =>
  statement.baseSalaryVnd + statement.kgAmountVnd + (statement.handlingAmountVnd ?? 0) + (statement.kpiBonusVnd ?? 0)

export function replacePenalty(statement: CalculatedDriverPayroll, penalty: Penalty): CalculatedDriverPayroll {
  const { penaltyVnd: _amount, penaltyNote: _note, ...rest } = statement
  return withPenalty({ ...rest, totalSalaryVnd: grossOf(statement) }, penalty)
}

/** Tính bản nháp của kỳ cho mọi tài xế đang hoạt động, giữ tiền phạt đã ghi; `null` khi chưa có mức lương. */
export function calculateDriverDraft(
  state: DriverPayrollState,
  drivers: readonly User[],
  period: PayrollPeriodKey,
): PeriodRecord<CalculatedDriverPayroll> | null {
  const rate = inForce(state.rates, period)
  if (rate === undefined) return null
  const before = state.periods.get(period)?.statements ?? []
  const record: PeriodRecord<CalculatedDriverPayroll> = {
    status: 'DRAFT',
    statements: drivers.map((driver) =>
      withPenalty(statementOf(state, rate, driver, period), penaltyOf(before.find((item) => item.driverId === driver.id))),
    ),
  }
  state.periods.set(period, record)
  return record
}

function seedState(drivers: readonly User[]): DriverPayrollState {
  const current = currentPayrollPeriod()
  const state: DriverPayrollState = {
    rates: [{ id: 'RATE-1', period: shiftPayrollPeriod(current, DRIVER_RATE_OFFSET), ...DRIVER_RATE }],
    baseSalaries: [],
    periods: new Map(),
    trips: new Map(DRIVER_TRIP_SEEDS.map((seed) => [`${seed.driverId}|${shiftPayrollPeriod(current, seed.offset)}`, seed.trips])),
  }
  for (const seed of DRIVER_PERIOD_SEEDS) {
    const record = calculateDriverDraft(state, drivers, shiftPayrollPeriod(current, seed.offset))
    if (record !== null) record.status = seed.status
  }
  return state
}

/** Bảng lương tài xế của công ty người đang đăng nhập; phiếu tài xế tự xem đọc cùng dữ liệu. */
export const driverPayrollSession = createPayrollStore<DriverPayrollState>('driver', {
  seed: seedState,
  empty: () => ({ rates: [], baseSalaries: [], periods: new Map(), trips: new Map() }),
})
