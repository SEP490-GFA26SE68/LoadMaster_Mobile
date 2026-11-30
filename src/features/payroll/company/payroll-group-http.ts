import { isApiError, type ApiClient } from '@/data/http'

import type { NumericDto } from '../payroll-http-dto'
import type { PayrollPeriodStatus } from '../payroll-model'
import { comparePayrollPeriod, isPayrollPeriodKey, type PayrollPeriodKey } from '../payroll-period'
import type { PayrollRateVersion, PersonBaseSalaryInput } from './payroll-groups'

/** Phần chung của một phiên bản mức lương mà ba nhóm cùng trả. */
export type RateVersionDto = {
  readonly id: number | string
  readonly effectiveFrom: string
  readonly baseSalaryVnd?: NumericDto
  readonly periodStatus?: PayrollPeriodStatus | null
}

/** Phần chung của một kỳ lương mà ba nhóm cùng trả. */
export type PeriodHeaderDto = {
  readonly period?: string | null
  readonly status: PayrollPeriodStatus
}

type GroupEndpoints<RateDto, Rate, PeriodDto, Period> = {
  /** Gốc của nhóm, ví dụ `/api/company/payroll`. */
  readonly base: string
  /** Đoạn đường dẫn của người trong nhóm. */
  readonly people: 'drivers' | 'dispatchers' | 'workers'
  readonly client: () => ApiClient
  readonly mapRate: (dto: RateDto) => Rate
  readonly mapPeriod: (dto: PeriodDto, requested: PayrollPeriodKey) => Period
}

const firstDay = (period: PayrollPeriodKey) => `${period}-01`

export function ratePeriodOf(dto: RateVersionDto): PayrollPeriodKey {
  const period = dto.effectiveFrom.slice(0, 7)
  if (!isPayrollPeriodKey(period)) throw new Error(`Mức lương ${dto.id}: tháng áp dụng sai dạng`)
  return period
}

export function periodKeyOf(dto: PeriodHeaderDto, requested: PayrollPeriodKey): PayrollPeriodKey {
  return typeof dto.period === 'string' && isPayrollPeriodKey(dto.period) ? dto.period : requested
}

/** Các lượt gọi giống hệt nhau giữa ba nhóm lương; mỗi nhóm chỉ khác đường dẫn và cách đổi DTO. */
export function payrollGroupHttp<RateDto extends RateVersionDto, Rate extends PayrollRateVersion, PeriodDto, Period>({
  base,
  people,
  client,
  mapRate,
  mapPeriod,
}: GroupEndpoints<RateDto, Rate, PeriodDto, Period>) {
  const periodPath = (period: PayrollPeriodKey) => `${base}/periods/${encodeURIComponent(period)}`
  const personPath = (period: PayrollPeriodKey, personId: string) => `${periodPath(period)}/${people}/${encodeURIComponent(personId)}`
  const act = async (period: PayrollPeriodKey, action: 'calculate' | 'lock' | 'unlock') =>
    mapPeriod(await client().post<PeriodDto>(`${periodPath(period)}/${action}`), period)

  return {
    personPath,
    async listRates(): Promise<readonly Rate[]> {
      const rates = (await client().get<readonly RateDto[]>(`${base}/settings`)).map(mapRate)
      return rates.sort((a, b) => comparePayrollPeriod(b.period, a.period))
    },
    async saveRate({ period, ...rate }: { readonly period: PayrollPeriodKey } & Record<string, unknown>): Promise<Rate> {
      return mapRate(await client().put<RateDto>(`${base}/settings`, { body: { effectiveFrom: firstDay(period), ...rate } }))
    },
    async setBaseSalary({ personId, period, baseSalaryVnd }: PersonBaseSalaryInput): Promise<void> {
      await client().put(`${base}/${people}/${encodeURIComponent(personId)}/base-salary`, { body: { effectiveFrom: firstDay(period), baseSalaryVnd } })
    },
    async fetchPeriod(period: PayrollPeriodKey): Promise<Period | null> {
      try {
        return mapPeriod(await client().get<PeriodDto>(periodPath(period)), period)
      } catch (error) {
        if (isApiError(error) && error.code === 'PAYROLL_PERIOD_NOT_FOUND') return null
        throw error
      }
    },
    calculate: (period: PayrollPeriodKey) => act(period, 'calculate'),
    lock: (period: PayrollPeriodKey) => act(period, 'lock'),
    unlock: (period: PayrollPeriodKey) => act(period, 'unlock'),
    async deleteDraft(period: PayrollPeriodKey): Promise<void> {
      await client().delete(periodPath(period))
    },
  }
}
