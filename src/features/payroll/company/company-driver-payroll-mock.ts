import { ApiError } from '@/data/http'

import type { PayrollPeriodKey } from '../payroll-period'
import type { CompanyDriverPayrollApi } from './company-driver-payroll-api'
import type { CalculatedDriverPayroll, DriverPayrollPeriod } from './company-driver-payroll-model'
import { calculateDriverDraft, driverPayrollSession, grossOf, penaltyOf, replacePenalty } from './driver-payroll-state'
import { mockPayrollGroup, refuseLocked, requirePeriod } from './payroll-group-mock'
import type { PeriodRecord } from './payroll-store'

function periodOf(period: PayrollPeriodKey, { status, statements }: PeriodRecord<CalculatedDriverPayroll>): DriverPayrollPeriod {
  return {
    period,
    status,
    drivers: statements.map((statement) => ({
      driverId: statement.driverId,
      driverName: statement.driverName,
      baseSalaryVnd: statement.baseSalaryVnd,
      totalKg: statement.totalKg,
      kgAmountVnd: statement.kgAmountVnd,
      handlingAmountVnd: statement.handlingAmountVnd ?? 0,
      kpiAchieved: statement.kpiAchieved ?? false,
      kpiAmountVnd: statement.kpiBonusVnd ?? 0,
      ...penaltyOf(statement),
      totalSalaryVnd: statement.totalSalaryVnd,
    })),
  }
}

/** Kho mẫu của bảng lương tài xế công ty, theo luật của máy chủ; phiếu tài xế tự xem đọc cùng dữ liệu (`payroll-mock.ts`). */
export function mockCompanyDriverPayrollApi(): CompanyDriverPayrollApi {
  return {
    ...mockPayrollGroup({
      session: driverPayrollSession,
      calculateDraft: calculateDriverDraft,
      toPeriod: periodOf,
      checkRate: (input) => {
        if (input.kpiTargetKg !== null && Math.round(input.kpiBonusVnd ?? 0) <= 0) throw new ApiError('PAYROLL_KPI_BONUS_REQUIRED', { status: 400 })
      },
      lockedRates: 'used',
    }),
    async fetchStatement(period, driverId) {
      const { state, people } = await driverPayrollSession()
      const record = state.periods.get(period)
      const statement = record?.statements.find((item) => item.driverId === driverId)
      if (record !== undefined && statement !== undefined) return { ...statement, status: record.status }
      const driver = people.find((item) => item.id === driverId)
      if (driver === undefined) throw new ApiError('USER_NOT_FOUND', { status: 404 })
      return { calculated: false, period, status: record?.status ?? null, driverId, driverName: driver.fullName }
    },
    async setPenalty({ driverId, period, penaltyVnd, note }) {
      const { state } = await driverPayrollSession()
      const record = requirePeriod(state, period)
      refuseLocked(record)
      const statement = record.statements.find((item) => item.driverId === driverId)
      if (statement === undefined) throw new ApiError('USER_NOT_FOUND', { status: 404 })
      if (penaltyVnd > 0 && !note?.trim()) throw new ApiError('PAYROLL_PENALTY_NOTE_REQUIRED', { status: 400 })
      if (penaltyVnd > grossOf(statement)) throw new ApiError('PAYROLL_PENALTY_EXCEEDS_SALARY', { status: 400 })
      const penalty = { penaltyVnd, penaltyNote: penaltyVnd > 0 ? (note?.trim() ?? null) : null }
      record.statements = record.statements.map((item) => (item === statement ? replacePenalty(item, penalty) : item))
      return periodOf(period, record)
    },
  }
}
