import { api, isApiError, type ApiClient } from '@/data/http'

import { toNumber, toOptionalNumber, type NumericDto } from '../payroll-http-dto'
import type { PayrollPeriodStatus } from '../payroll-model'
import { comparePayrollPeriod, isPayrollPeriodKey, type PayrollPeriodKey } from '../payroll-period'
import { mapWarehousePayroll, type WarehousePayrollStatementDto } from '../warehouse-payroll-mapping'
import type { CompanyWarehousePayrollApi } from './company-warehouse-payroll-api'
import type { WarehousePayrollPeriod, WarehousePayrollRate, WarehousePayrollWorkerRow } from './company-warehouse-payroll-model'

/** Khớp `CompanyWarehousePayrollRateResponse` của backend. */
type RateDto = {
  readonly id: number | string
  readonly effectiveFrom: string
  readonly baseSalaryVnd?: NumericDto
  readonly rateVndPerKg?: NumericDto
  readonly kpiTargetKg?: NumericDto
  readonly kpiBonusVnd?: NumericDto
  readonly periodStatus?: PayrollPeriodStatus | null
}

/** Khớp `WarehousePayrollSummaryResponse` của backend. */
type WorkerDto = {
  readonly workerId: number | string
  readonly workerName?: string | null
  readonly baseSalaryVnd?: NumericDto
  readonly loadedPackages?: NumericDto
  readonly loadedKg?: NumericDto
  readonly loadedAmountVnd?: NumericDto
  readonly kpiAchieved?: boolean | null
  readonly kpiBonusVnd?: NumericDto
  readonly totalSalaryVnd?: NumericDto
}

/** Khớp `WarehousePayrollPeriodResponse` của backend. */
type PeriodDto = {
  readonly period?: string | null
  readonly status: PayrollPeriodStatus
  readonly workers?: readonly WorkerDto[] | null
}

const BASE = '/api/company/warehouse-payroll'
const periodPath = (period: PayrollPeriodKey) => `${BASE}/periods/${encodeURIComponent(period)}`
const firstDay = (period: PayrollPeriodKey) => `${period}-01`

function mapRate(dto: RateDto): WarehousePayrollRate {
  const period = dto.effectiveFrom.slice(0, 7)
  if (!isPayrollPeriodKey(period)) throw new Error(`Mức lương ${dto.id}: tháng áp dụng sai dạng`)
  return {
    id: String(dto.id),
    period,
    baseSalaryVnd: toNumber(dto.baseSalaryVnd),
    rateVndPerKg: toNumber(dto.rateVndPerKg),
    kpiTargetKg: toOptionalNumber(dto.kpiTargetKg) ?? null,
    kpiBonusVnd: toOptionalNumber(dto.kpiBonusVnd) ?? null,
    periodStatus: dto.periodStatus ?? null,
  }
}

function mapWorker(dto: WorkerDto): WarehousePayrollWorkerRow {
  return {
    workerId: String(dto.workerId),
    workerName: dto.workerName ?? '',
    baseSalaryVnd: toNumber(dto.baseSalaryVnd),
    loadedPackages: toNumber(dto.loadedPackages),
    loadedKg: toNumber(dto.loadedKg),
    loadedAmountVnd: toNumber(dto.loadedAmountVnd),
    kpiAchieved: dto.kpiAchieved ?? null,
    kpiBonusVnd: toNumber(dto.kpiBonusVnd),
    totalSalaryVnd: toNumber(dto.totalSalaryVnd),
  }
}

function mapPeriod(dto: PeriodDto, requested: PayrollPeriodKey): WarehousePayrollPeriod {
  const period = typeof dto.period === 'string' && isPayrollPeriodKey(dto.period) ? dto.period : requested
  return { period, status: dto.status, workers: (dto.workers ?? []).map(mapWorker) }
}

/** Nguồn backend của bảng lương kho công ty (`CompanyWarehousePayrollController`, vai trò quản lý công ty). */
export function httpCompanyWarehousePayrollApi({ client = api }: { readonly client?: () => ApiClient } = {}): CompanyWarehousePayrollApi {
  return {
    async listRates() {
      const rates = (await client().get<readonly RateDto[]>(`${BASE}/settings`)).map(mapRate)
      return rates.sort((a, b) => comparePayrollPeriod(b.period, a.period))
    },
    async saveRate({ period, ...rate }) {
      return mapRate(await client().put<RateDto>(`${BASE}/settings`, { body: { effectiveFrom: firstDay(period), ...rate } }))
    },
    async setBaseSalary({ workerId, period, baseSalaryVnd }) {
      await client().put(`${BASE}/workers/${encodeURIComponent(workerId)}/base-salary`, { body: { effectiveFrom: firstDay(period), baseSalaryVnd } })
    },
    async fetchPeriod(period) {
      try {
        return mapPeriod(await client().get<PeriodDto>(periodPath(period)), period)
      } catch (error) {
        if (isApiError(error) && error.code === 'PAYROLL_PERIOD_NOT_FOUND') return null
        throw error
      }
    },
    async calculate(period) {
      return mapPeriod(await client().post<PeriodDto>(`${periodPath(period)}/calculate`), period)
    },
    async lock(period) {
      return mapPeriod(await client().post<PeriodDto>(`${periodPath(period)}/lock`), period)
    },
    async unlock(period) {
      return mapPeriod(await client().post<PeriodDto>(`${periodPath(period)}/unlock`), period)
    },
    async deleteDraft(period) {
      await client().delete(periodPath(period))
    },
    async fetchWorker(period, workerId) {
      const dto = await client().get<WarehousePayrollStatementDto>(`${periodPath(period)}/workers/${encodeURIComponent(workerId)}`)
      return mapWarehousePayroll(dto, period)
    },
  }
}
