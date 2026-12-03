import { api, type ApiClient } from '@/data/http'

import { toNumber, type NumericDto } from '../payroll-http-dto'
import type { PayrollPeriodStatus } from '../payroll-model'
import type { PayrollPeriodKey } from '../payroll-period'
import type { CompanyDispatcherPayrollApi } from './company-dispatcher-payroll-api'
import type { DispatcherPayrollPeriod, DispatcherPayrollRate, DispatcherPayrollRow, DispatcherPayrollStatement } from './company-dispatcher-payroll-model'
import { payrollGroupHttp, periodKeyOf, ratePeriodOf, type PeriodHeaderDto, type RateVersionDto } from './payroll-group-http'

/** Khớp `DispatcherPayrollRateResponse` của backend. */
type RateDto = RateVersionDto & {
  readonly overtimeVndPerHour?: NumericDto
  readonly overtimeHoursPerDay?: NumericDto
  readonly overtimeDaysPerMonth?: NumericDto
  readonly kpiAmountVnd?: NumericDto
}

/** Khớp `DispatcherPayrollSummaryResponse` của backend. */
type DispatcherDto = {
  readonly dispatcherId: number | string
  readonly dispatcherName?: string | null
  readonly baseSalaryVnd?: NumericDto
  readonly overtimeDays?: NumericDto
  readonly overtimeAmountVnd?: NumericDto
  readonly kpiAmountVnd?: NumericDto
  readonly penaltyVnd?: NumericDto
  readonly penaltyNote?: string | null
  readonly totalSalaryVnd?: NumericDto
}

/** Khớp `DispatcherPayrollPeriodResponse` của backend. */
type PeriodDto = PeriodHeaderDto & {
  readonly kpiAmountVnd?: NumericDto
  readonly dispatchers?: readonly DispatcherDto[] | null
}

/** Khớp `DispatcherPayrollStatementResponse` của backend (phiếu quản lý xem và phiếu của chính điều phối viên). */
export type DispatcherStatementDto = DispatcherDto & {
  readonly calculated: boolean
  readonly period?: string | null
  readonly status?: PayrollPeriodStatus | null
  readonly overtimeVndPerHour?: NumericDto
  readonly overtimeHoursPerDay?: NumericDto
}

function mapRate(dto: RateDto): DispatcherPayrollRate {
  return {
    id: String(dto.id),
    period: ratePeriodOf(dto),
    baseSalaryVnd: toNumber(dto.baseSalaryVnd),
    overtimeVndPerHour: toNumber(dto.overtimeVndPerHour),
    overtimeHoursPerDay: toNumber(dto.overtimeHoursPerDay),
    overtimeDaysPerMonth: toNumber(dto.overtimeDaysPerMonth),
    kpiAmountVnd: toNumber(dto.kpiAmountVnd),
    periodStatus: dto.periodStatus ?? null,
  }
}

function mapDispatcher(dto: DispatcherDto): DispatcherPayrollRow {
  return {
    dispatcherId: String(dto.dispatcherId),
    dispatcherName: dto.dispatcherName ?? '',
    baseSalaryVnd: toNumber(dto.baseSalaryVnd),
    overtimeDays: toNumber(dto.overtimeDays),
    overtimeAmountVnd: toNumber(dto.overtimeAmountVnd),
    kpiAmountVnd: toNumber(dto.kpiAmountVnd),
    penaltyVnd: toNumber(dto.penaltyVnd),
    penaltyNote: dto.penaltyNote?.trim() ? dto.penaltyNote.trim() : null,
    totalSalaryVnd: toNumber(dto.totalSalaryVnd),
  }
}

function mapPeriod(dto: PeriodDto, requested: PayrollPeriodKey): DispatcherPayrollPeriod {
  return {
    period: periodKeyOf(dto, requested),
    status: dto.status,
    kpiAmountVnd: toNumber(dto.kpiAmountVnd),
    dispatchers: (dto.dispatchers ?? []).map(mapDispatcher),
  }
}

export function mapDispatcherStatement(dto: DispatcherStatementDto, requested: PayrollPeriodKey): DispatcherPayrollStatement {
  const status = dto.status ?? null
  const period = periodKeyOf({ period: dto.period ?? null, status: status ?? 'DRAFT' }, requested)
  if (!dto.calculated) return { calculated: false, period, status, dispatcherId: String(dto.dispatcherId), dispatcherName: dto.dispatcherName ?? null }
  return {
    ...mapDispatcher(dto),
    calculated: true,
    period,
    status: status ?? 'DRAFT',
    overtimeVndPerHour: toNumber(dto.overtimeVndPerHour),
    overtimeHoursPerDay: toNumber(dto.overtimeHoursPerDay),
  }
}

/** Nguồn backend của bảng lương điều phối công ty (`CompanyDispatcherPayrollController`, vai trò quản lý công ty). */
export function httpCompanyDispatcherPayrollApi({ client = api }: { readonly client?: () => ApiClient } = {}): CompanyDispatcherPayrollApi {
  const { personPath, ...common } = payrollGroupHttp({ base: '/api/company/dispatcher-payroll', people: 'dispatchers', client, mapRate, mapPeriod })
  return {
    ...common,
    async fetchStatement(period, dispatcherId) {
      return mapDispatcherStatement(await client().get<DispatcherStatementDto>(personPath(period, dispatcherId)), period)
    },
    async updateLine({ dispatcherId, period, overtimeDays, kpiAmountVnd }) {
      return mapPeriod(await client().put<PeriodDto>(personPath(period, dispatcherId), { body: { overtimeDays, kpiAmountVnd } }), period)
    },
  }
}
