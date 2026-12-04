import { api, type ApiClient } from '@/data/http'

import { mapPayrollStatement } from '../payroll-http'
import { toNumber, toOptionalNumber, type NumericDto, type PayrollStatementDto } from '../payroll-http-dto'
import type { PayrollPeriodKey } from '../payroll-period'
import type { CompanyDriverPayrollApi } from './company-driver-payroll-api'
import type { DriverPayrollPeriod, DriverPayrollRate, DriverPayrollRow, DriverPayrollStatement } from './company-driver-payroll-model'
import { payrollGroupHttp, periodKeyOf, ratePeriodOf, type PeriodHeaderDto, type RateVersionDto } from './payroll-group-http'

/** Khớp `CompanyPayrollRateResponse` của backend. */
type RateDto = RateVersionDto & {
  readonly rateVndPerKg?: NumericDto
  readonly commissionPercent?: NumericDto
  readonly handlingFeeVndPerKg?: NumericDto
  readonly handlingDriverPercent?: NumericDto
  readonly kpiTargetKg?: NumericDto
  readonly kpiBonusVnd?: NumericDto
}

/** Khớp `PayrollSummaryResponse` của backend. */
type DriverDto = {
  readonly driverId: number | string
  readonly driverName?: string | null
  readonly baseSalaryVnd?: NumericDto
  readonly totalKg?: NumericDto
  readonly kgAmountVnd?: NumericDto
  readonly handlingAmountVnd?: NumericDto
  readonly kpiAchieved?: boolean | null
  readonly kpiAmountVnd?: NumericDto
  readonly penaltyVnd?: NumericDto
  readonly penaltyNote?: string | null
  readonly totalSalaryVnd?: NumericDto
}

/** Khớp `PayrollPeriodResponse` của backend. */
type PeriodDto = PeriodHeaderDto & { readonly drivers?: readonly DriverDto[] | null }

function mapRate(dto: RateDto): DriverPayrollRate {
  const kpiTargetKg = toOptionalNumber(dto.kpiTargetKg) ?? null
  return {
    id: String(dto.id),
    period: ratePeriodOf(dto),
    baseSalaryVnd: toNumber(dto.baseSalaryVnd),
    rateVndPerKg: toNumber(dto.rateVndPerKg),
    commissionPercent: toNumber(dto.commissionPercent),
    handlingFeeVndPerKg: toNumber(dto.handlingFeeVndPerKg),
    handlingDriverPercent: toNumber(dto.handlingDriverPercent),
    kpiTargetKg,
    kpiBonusVnd: kpiTargetKg === null ? null : toNumber(dto.kpiBonusVnd),
    periodStatus: dto.periodStatus ?? null,
  }
}

function mapDriver(dto: DriverDto): DriverPayrollRow {
  return {
    driverId: String(dto.driverId),
    driverName: dto.driverName ?? '',
    baseSalaryVnd: toNumber(dto.baseSalaryVnd),
    totalKg: toNumber(dto.totalKg),
    kgAmountVnd: toNumber(dto.kgAmountVnd),
    handlingAmountVnd: toNumber(dto.handlingAmountVnd),
    kpiAchieved: dto.kpiAchieved ?? false,
    kpiAmountVnd: toNumber(dto.kpiAmountVnd),
    penaltyVnd: toNumber(dto.penaltyVnd),
    penaltyNote: dto.penaltyNote?.trim() ? dto.penaltyNote.trim() : null,
    totalSalaryVnd: toNumber(dto.totalSalaryVnd),
  }
}

function mapPeriod(dto: PeriodDto, requested: PayrollPeriodKey): DriverPayrollPeriod {
  return { period: periodKeyOf(dto, requested), status: dto.status, drivers: (dto.drivers ?? []).map(mapDriver) }
}

/** Phiếu tài xế tự xem, thêm kg của phương án và phần chia của từng chuyến. */
function mapStatement(dto: PayrollStatementDto, requested: PayrollPeriodKey): DriverPayrollStatement {
  const statement = mapPayrollStatement(dto, requested)
  if (!statement.calculated) return statement
  const lines = dto.trips ?? []
  const trips = statement.trips.map((trip, index) => ({
    ...trip,
    planKg: toNumber(lines[index]?.planKg),
    sharePercent: toNumber(lines[index]?.sharePercent),
  }))
  return { ...statement, trips }
}

/** Nguồn backend của bảng lương tài xế công ty (`CompanyPayrollController`, vai trò quản lý công ty). */
export function httpCompanyDriverPayrollApi({ client = api }: { readonly client?: () => ApiClient } = {}): CompanyDriverPayrollApi {
  const { personPath, ...common } = payrollGroupHttp({ base: '/api/company/payroll', people: 'drivers', client, mapRate, mapPeriod })
  return {
    ...common,
    async fetchStatement(period, driverId) {
      return mapStatement(await client().get<PayrollStatementDto>(personPath(period, driverId)), period)
    },
    async setPenalty({ driverId, period, penaltyVnd, note }) {
      return mapPeriod(await client().put<PeriodDto>(`${personPath(period, driverId)}/penalty`, { body: { penaltyVnd, note } }), period)
    },
  }
}
