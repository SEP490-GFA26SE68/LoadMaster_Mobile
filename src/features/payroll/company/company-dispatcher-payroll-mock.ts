import { ApiError } from '@/data/http'

import type { PayrollPeriodKey } from '../payroll-period'
import type { CompanyDispatcherPayrollApi } from './company-dispatcher-payroll-api'
import { daysInPeriod, type CalculatedDispatcherPayroll, type DispatcherPayrollPeriod } from './company-dispatcher-payroll-model'
import {
  calculateDispatcherDraft,
  dispatcherPayrollSession,
  scoredStatement,
  unlockOthers,
  type DispatcherPayrollState,
} from './dispatcher-payroll-state'
import { mockPayrollGroup, requirePeriod } from './payroll-group-mock'
import { inForce, type PeriodRecord } from './payroll-store'

function periodOf(
  period: PayrollPeriodKey,
  { status, statements }: PeriodRecord<CalculatedDispatcherPayroll>,
  state: DispatcherPayrollState,
): DispatcherPayrollPeriod {
  return {
    period,
    status,
    kpiAmountVnd: inForce(state.rates, period)?.kpiAmountVnd ?? 0,
    dispatchers: statements.map((statement) => ({
      dispatcherId: statement.dispatcherId,
      dispatcherName: statement.dispatcherName,
      baseSalaryVnd: statement.baseSalaryVnd,
      overtimeDays: statement.overtimeDays,
      overtimeAmountVnd: statement.overtimeAmountVnd,
      kpiAmountVnd: statement.kpiAmountVnd,
      penaltyVnd: statement.penaltyVnd,
      penaltyNote: statement.penaltyNote,
      totalSalaryVnd: statement.totalSalaryVnd,
    })),
  }
}

/** Kho mẫu của bảng lương điều phối công ty, theo luật của máy chủ. */
export function mockCompanyDispatcherPayrollApi(): CompanyDispatcherPayrollApi {
  return {
    ...mockPayrollGroup({
      session: dispatcherPayrollSession,
      calculateDraft: calculateDispatcherDraft,
      toPeriod: periodOf,
      lockedRates: 'create',
      onLock: unlockOthers,
    }),
    async fetchStatement(period, dispatcherId) {
      const { state, people } = await dispatcherPayrollSession()
      const record = state.periods.get(period)
      const statement = record?.statements.find((item) => item.dispatcherId === dispatcherId)
      if (record !== undefined && statement !== undefined) return { ...statement, status: record.status }
      const dispatcher = people.find((item) => item.id === dispatcherId)
      if (dispatcher === undefined) throw new ApiError('USER_NOT_FOUND', { status: 404 })
      return { calculated: false, period, status: record?.status ?? null, dispatcherId, dispatcherName: dispatcher.fullName }
    },
    async updateLine({ dispatcherId, period, overtimeDays, kpiAmountVnd }) {
      const { state } = await dispatcherPayrollSession()
      const record = requirePeriod(state, period)
      const statement = record.statements.find((item) => item.dispatcherId === dispatcherId)
      if (statement === undefined) throw new ApiError('USER_NOT_FOUND', { status: 404 })
      if (overtimeDays < 0 || overtimeDays > daysInPeriod(period)) throw new ApiError('PAYROLL_INVALID_OVERTIME_DAYS', { status: 400 })
      const bonus = inForce(state.rates, period)?.kpiAmountVnd ?? 0
      const score = { overtimeDays, kpiAmountVnd: kpiAmountVnd > 0 && bonus > 0 ? bonus : kpiAmountVnd }
      record.statements = record.statements.map((item) => (item === statement ? scoredStatement(item, score) : item))
      return periodOf(period, record, state)
    },
  }
}
