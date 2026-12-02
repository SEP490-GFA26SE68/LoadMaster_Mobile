import { api, type ApiClient } from '@/data/http'

import { toNumber, toOptionalNumber, type NumericDto } from '../payroll-http-dto'
import type { PayrollPeriodKey } from '../payroll-period'
import { mapWarehousePayroll, type WarehousePayrollStatementDto } from '../warehouse-payroll-mapping'
import type { CompanyWarehousePayrollApi } from './company-warehouse-payroll-api'
import type { WarehousePayrollPeriod, WarehousePayrollRate, WarehousePayrollWorkerRow } from './company-warehouse-payroll-model'
import { payrollGroupHttp, periodKeyOf, ratePeriodOf, type PeriodHeaderDto, type RateVersionDto } from './payroll-group-http'

/** Khớp `CompanyWarehousePayrollRateResponse` của backend. */
type RateDto = RateVersionDto & {
  readonly rateVndPerKg?: NumericDto
  readonly kpiTargetKg?: NumericDto
  readonly kpiBonusVnd?: NumericDto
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
  readonly penaltyVnd?: NumericDto
  readonly penaltyNote?: string | null
  readonly totalSalaryVnd?: NumericDto
}

/** Khớp `WarehousePayrollPeriodResponse` của backend. */
type PeriodDto = PeriodHeaderDto & { readonly workers?: readonly WorkerDto[] | null }

function mapRate(dto: RateDto): WarehousePayrollRate {
  return {
    id: String(dto.id),
    period: ratePeriodOf(dto),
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
    penaltyVnd: toNumber(dto.penaltyVnd),
    penaltyNote: dto.penaltyNote?.trim() ? dto.penaltyNote.trim() : null,
    totalSalaryVnd: toNumber(dto.totalSalaryVnd),
  }
}

function mapPeriod(dto: PeriodDto, requested: PayrollPeriodKey): WarehousePayrollPeriod {
  return { period: periodKeyOf(dto, requested), status: dto.status, workers: (dto.workers ?? []).map(mapWorker) }
}

/** Nguồn backend của bảng lương kho công ty (`CompanyWarehousePayrollController`, vai trò quản lý công ty). */
export function httpCompanyWarehousePayrollApi({ client = api }: { readonly client?: () => ApiClient } = {}): CompanyWarehousePayrollApi {
  const { personPath, ...common } = payrollGroupHttp({ base: '/api/company/warehouse-payroll', people: 'workers', client, mapRate, mapPeriod })
  return {
    ...common,
    async fetchWorker(period, workerId) {
      return mapWarehousePayroll(await client().get<WarehousePayrollStatementDto>(personPath(period, workerId)), period)
    },
  }
}
