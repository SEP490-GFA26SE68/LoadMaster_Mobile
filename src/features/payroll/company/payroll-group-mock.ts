import { ApiError } from '@/data/http'
import type { User } from '@/types/user'

import type { PayrollPeriodStatus } from '../payroll-model'
import { comparePayrollPeriod, currentPayrollPeriod, shiftPayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { PayrollGroupApi } from './payroll-groups'
import { inForce, type PayrollSession, type PayrollState, type PeriodRecord, type RateInputBase } from './payroll-store'

type GroupRules<RateInput extends RateInputBase, Statement, State extends PayrollState<RateInput, Statement>, Period> = {
  readonly session: () => Promise<PayrollSession<State>>
  /** Tính và ghi bản nháp của kỳ; `null` khi chưa có mức lương. */
  readonly calculateDraft: (state: State, people: readonly User[], period: PayrollPeriodKey) => PeriodRecord<Statement> | null
  readonly toPeriod: (period: PayrollPeriodKey, record: PeriodRecord<Statement>, state: State) => Period
  /** Kiểm riêng của nhóm trước khi lưu mức lương. */
  readonly checkRate?: (input: RateInput) => void
  /**
   * Kỳ đã chốt chặn lần lưu nào: `month` phiên bản của chính tháng đó; `used` thêm phiên bản mà một kỳ đã chốt đang dùng; `create` chỉ chặn
   * phiên bản mới.
   */
  readonly lockedRates: 'month' | 'used' | 'create'
  /** Việc kèm theo khi chốt một kỳ. */
  readonly onLock?: (state: State, period: PayrollPeriodKey) => void
}

export function requirePeriod<Statement>(state: { readonly periods: ReadonlyMap<PayrollPeriodKey, PeriodRecord<Statement>> }, period: PayrollPeriodKey) {
  const record = state.periods.get(period)
  if (record === undefined) throw new ApiError('PAYROLL_PERIOD_NOT_FOUND', { status: 404 })
  return record
}

export function refuseLocked(record: { readonly status: PayrollPeriodStatus } | undefined): void {
  if (record?.status === 'LOCKED') throw new ApiError('PAYROLL_PERIOD_LOCKED', { status: 409 })
}

const tooEarly = () => new ApiError('PAYROLL_RATE_EFFECTIVE_DATE_TOO_EARLY', { status: 400 })

/** Phần kho mẫu giống nhau của ba nhóm lương, theo luật của máy chủ. */
export function mockPayrollGroup<RateInput extends RateInputBase, Statement, State extends PayrollState<RateInput, Statement>, Period>({
  session,
  calculateDraft,
  toPeriod,
  checkRate,
  lockedRates,
  onLock,
}: GroupRules<RateInput, Statement, State, Period>): PayrollGroupApi<
  RateInput & { readonly id: string; readonly periodStatus: PayrollPeriodStatus | null },
  RateInput,
  Period
> {
  const statusOf = (state: State, period: PayrollPeriodKey) => state.periods.get(period)?.status ?? null

  /** Mức lương đổi từ `from`: các bản nháp từ tháng đó tính lại, kỳ đã chốt giữ nguyên. */
  const recalculateDrafts = (state: State, people: readonly User[], from: PayrollPeriodKey) => {
    for (const [period, record] of [...state.periods]) {
      if (record.status === 'DRAFT' && comparePayrollPeriod(period, from) >= 0) calculateDraft(state, people, period)
    }
  }

  const refuseLockedRate = (state: State, period: PayrollPeriodKey, exists: boolean) => {
    if (!(exists && lockedRates === 'create')) refuseLocked(state.periods.get(period))
    if (!exists || lockedRates !== 'used') return
    for (const [key, record] of state.periods) {
      if (inForce(state.rates, key)?.period === period) refuseLocked(record)
    }
  }

  return {
    async listRates() {
      const { state } = await session()
      return state.rates
        .map((rate) => ({ ...rate, periodStatus: statusOf(state, rate.period) }))
        .sort((a, b) => comparePayrollPeriod(b.period, a.period))
    },
    async saveRate(input) {
      const { state, people } = await session()
      checkRate?.(input)
      const existing = state.rates.findIndex((rate) => rate.period === input.period)
      refuseLockedRate(state, input.period, existing !== -1)
      const earliest = state.rates.length === 0 ? currentPayrollPeriod() : shiftPayrollPeriod(currentPayrollPeriod(), 1)
      if (existing === -1 && comparePayrollPeriod(input.period, earliest) < 0) throw tooEarly()
      const rate = { ...input, id: state.rates[existing]?.id ?? `RATE-${state.rates.length + 1}` }
      if (existing === -1) state.rates.push(rate)
      else state.rates[existing] = rate
      recalculateDrafts(state, people, input.period)
      return { ...rate, periodStatus: statusOf(state, input.period) }
    },
    async setBaseSalary(input) {
      const { state, people } = await session()
      if (!people.some((person) => person.id === input.personId)) throw new ApiError('USER_NOT_FOUND', { status: 404 })
      if (comparePayrollPeriod(input.period, currentPayrollPeriod()) <= 0) throw tooEarly()
      const existing = state.baseSalaries.findIndex((item) => item.personId === input.personId && item.period === input.period)
      if (existing === -1) state.baseSalaries.push(input)
      else state.baseSalaries[existing] = input
      recalculateDrafts(state, people, input.period)
    },
    async fetchPeriod(period) {
      const { state } = await session()
      const record = state.periods.get(period)
      return record === undefined ? null : toPeriod(period, record, state)
    },
    async calculate(period) {
      const { state, people } = await session()
      refuseLocked(state.periods.get(period))
      const record = calculateDraft(state, people, period)
      if (record === null) throw new ApiError('PAYROLL_RATE_NOT_CONFIGURED', { status: 409 })
      return toPeriod(period, record, state)
    },
    async lock(period) {
      const { state } = await session()
      const record = requirePeriod(state, period)
      if (comparePayrollPeriod(period, currentPayrollPeriod()) > 0) throw new ApiError('PAYROLL_FUTURE_PERIOD_CANNOT_LOCK', { status: 400 })
      onLock?.(state, period)
      record.status = 'LOCKED'
      return toPeriod(period, record, state)
    },
    async unlock(period) {
      const { state } = await session()
      const record = requirePeriod(state, period)
      record.status = 'DRAFT'
      return toPeriod(period, record, state)
    },
    async deleteDraft(period) {
      const { state } = await session()
      refuseLocked(requirePeriod(state, period))
      state.periods.delete(period)
    },
  }
}
