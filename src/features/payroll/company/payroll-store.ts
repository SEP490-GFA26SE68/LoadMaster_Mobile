import { getMockDb } from '@/data/mock-db'
import { MockDbError, type MockDb } from '@/lib/mock-db'
import type { User } from '@/types/user'

import type { PayrollPeriodStatus } from '../payroll-model'
import { comparePayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { PersonBaseSalaryInput } from './payroll-groups'

/** Công ty mẫu có bảng lương (Long Bình); công ty kia chưa có mức lương nào. */
const PAYROLL_SEED_COMPANY = 'LOG-001'

type Versioned = { readonly period: PayrollPeriodKey }

export type RateInputBase = Versioned & { readonly baseSalaryVnd: number }

export type PeriodRecord<Statement> = {
  status: PayrollPeriodStatus
  statements: readonly Statement[]
}

/** Bảng lương một nhóm của một công ty trong kho mẫu. */
export type PayrollState<RateInput extends RateInputBase, Statement> = {
  readonly rates: (RateInput & { readonly id: string })[]
  readonly baseSalaries: PersonBaseSalaryInput[]
  readonly periods: Map<PayrollPeriodKey, PeriodRecord<Statement>>
}

/** Phiên bản mới nhất có hiệu lực ở kỳ `period`. */
export function inForce<T extends Versioned>(versions: readonly T[], period: PayrollPeriodKey): T | undefined {
  return versions
    .filter((version) => comparePayrollPeriod(version.period, period) <= 0)
    .sort((a, b) => comparePayrollPeriod(b.period, a.period))[0]
}

/** Lương cứng của một người trong kỳ: mức riêng không bao giờ thấp hơn mức chung. `null`: công ty chưa có mức lương cho kỳ. */
export function baseSalaryOf<RateInput extends RateInputBase, Statement>(
  state: PayrollState<RateInput, Statement>,
  personId: string,
  period: PayrollPeriodKey,
): number | null {
  const rate = inForce(state.rates, period)
  if (rate === undefined) return null
  const ownVersions = state.baseSalaries.filter((item) => item.personId === personId)
  return Math.max(rate.baseSalaryVnd, inForce(ownVersions, period)?.baseSalaryVnd ?? 0)
}

export type PayrollSession<State> = {
  readonly viewer: User
  readonly state: State
  /** Người của nhóm đang hoạt động trong công ty. */
  readonly people: readonly User[]
}

/**
 * Bảng lương một nhóm của công ty người đang đăng nhập; công ty mẫu dựng từ `seed` ở lần đọc đầu, công ty khác bắt đầu trống, và sống cùng
 * kho mẫu.
 */
export function createPayrollStore<State>(
  role: User['role'],
  { seed, empty }: { readonly seed: (people: readonly User[]) => State; readonly empty: () => State },
): () => Promise<PayrollSession<State>> {
  const states = new WeakMap<MockDb, Map<string, State>>()
  return async () => {
    const db = getMockDb()
    const viewer = db.sessionUser()
    if (!viewer) throw new MockDbError('NOT_SIGNED_IN', {})
    const companyId = viewer.companyId ?? ''
    const users = await db.listUsers()
    const people = users.filter((user) => user.role === role && user.status === 'active' && user.companyId === companyId)
    const companies = states.get(db) ?? new Map<string, State>()
    states.set(db, companies)
    let state = companies.get(companyId)
    if (state === undefined) {
      state = companyId === PAYROLL_SEED_COMPANY ? seed(people) : empty()
      companies.set(companyId, state)
    }
    return { viewer, state, people }
  }
}
