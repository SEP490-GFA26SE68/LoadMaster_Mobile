import { ApiError } from '@/data/http'

import { comparePayrollPeriod, currentPayrollPeriod, shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { CompanyWarehousePayrollApi } from './company-warehouse-payroll-api'
import type { WarehousePayrollPeriod } from './company-warehouse-payroll-model'
import { baseSalaryOf, calculateDraft, recalculateDrafts, warehousePayrollSession, type PeriodRecord, type WarehousePayrollState } from './warehouse-payroll-state'

function periodOf(period: PayrollPeriodKey, { status, statements }: PeriodRecord): WarehousePayrollPeriod {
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
      totalSalaryVnd: statement.totalSalaryVnd,
    })),
  }
}

function requirePeriod(state: WarehousePayrollState, period: PayrollPeriodKey): PeriodRecord {
  const record = state.periods.get(period)
  if (record === undefined) throw new ApiError('PAYROLL_PERIOD_NOT_FOUND', { status: 404 })
  return record
}

function refuseLocked(record: PeriodRecord | undefined): void {
  if (record?.status === 'LOCKED') throw new ApiError('PAYROLL_PERIOD_LOCKED', { status: 409 })
}

const tooEarly = () => new ApiError('PAYROLL_RATE_EFFECTIVE_DATE_TOO_EARLY', { status: 400 })

/** Kho mẫu của bảng lương kho công ty, theo luật của máy chủ; phiếu nhân viên kho tự xem đọc cùng dữ liệu (`warehouse-payroll-mock.ts`). */
export function mockCompanyWarehousePayrollApi(): CompanyWarehousePayrollApi {
  return {
    async listRates() {
      const { state } = await warehousePayrollSession()
      return state.rates
        .map((rate) => ({ ...rate, periodStatus: state.periods.get(rate.period)?.status ?? null }))
        .sort((a, b) => comparePayrollPeriod(b.period, a.period))
    },
    async saveRate(input) {
      const { state, workers } = await warehousePayrollSession()
      if (input.kpiTargetKg !== null && input.kpiBonusVnd === null) throw new ApiError('PAYROLL_KPI_BONUS_REQUIRED', { status: 400 })
      refuseLocked(state.periods.get(input.period))
      const existing = state.rates.findIndex((rate) => rate.period === input.period)
      const earliest = state.rates.length === 0 ? currentPayrollPeriod() : shiftPayrollPeriod(currentPayrollPeriod(), 1)
      if (existing === -1 && comparePayrollPeriod(input.period, earliest) < 0) throw tooEarly()
      const rate = { id: state.rates[existing]?.id ?? `RATE-${state.rates.length + 1}`, ...input }
      if (existing === -1) state.rates.push(rate)
      else state.rates[existing] = rate
      recalculateDrafts(state, workers, input.period)
      return { ...rate, periodStatus: state.periods.get(input.period)?.status ?? null }
    },
    async setBaseSalary(input) {
      const { state, workers } = await warehousePayrollSession()
      if (!workers.some((worker) => worker.id === input.workerId)) throw new ApiError('USER_NOT_FOUND', { status: 404 })
      if (comparePayrollPeriod(input.period, currentPayrollPeriod()) <= 0) throw tooEarly()
      const existing = state.baseSalaries.findIndex((item) => item.workerId === input.workerId && item.period === input.period)
      if (existing === -1) state.baseSalaries.push(input)
      else state.baseSalaries[existing] = input
      recalculateDrafts(state, workers, input.period)
    },
    async fetchPeriod(period) {
      const { state } = await warehousePayrollSession()
      const record = state.periods.get(period)
      return record === undefined ? null : periodOf(period, record)
    },
    async calculate(period) {
      const { state, workers } = await warehousePayrollSession()
      refuseLocked(state.periods.get(period))
      const record = calculateDraft(state, workers, period)
      if (record === null) throw new ApiError('PAYROLL_RATE_NOT_CONFIGURED', { status: 409 })
      return periodOf(period, record)
    },
    async lock(period) {
      const { state } = await warehousePayrollSession()
      const record = requirePeriod(state, period)
      if (comparePayrollPeriod(period, currentPayrollPeriod()) > 0) throw new ApiError('PAYROLL_FUTURE_PERIOD_CANNOT_LOCK', { status: 400 })
      record.status = 'LOCKED'
      return periodOf(period, record)
    },
    async unlock(period) {
      const { state } = await warehousePayrollSession()
      const record = requirePeriod(state, period)
      record.status = 'DRAFT'
      return periodOf(period, record)
    },
    async deleteDraft(period) {
      const { state } = await warehousePayrollSession()
      refuseLocked(requirePeriod(state, period))
      state.periods.delete(period)
    },
    async fetchWorker(period, workerId) {
      const { state, workers } = await warehousePayrollSession()
      const record = state.periods.get(period)
      const statement = record?.statements.find((item) => item.workerId === workerId)
      if (record !== undefined && statement !== undefined) return { ...statement, status: record.status }
      const worker = workers.find((item) => item.id === workerId)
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
