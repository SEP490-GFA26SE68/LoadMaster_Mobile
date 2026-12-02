import type { useFormat, useT } from '@/lib/i18n'

import { comparePayrollPeriod, type PayrollPeriodKey } from '../payroll-period'
import type { CompanyPayrollBoard, CompanyPayrollRate } from './company-payroll-sources'

/** Một người trong bảng lương của kỳ, đã thành chữ để danh sách vẽ giống nhau cho ba nhóm. */
export type BoardPerson = {
  readonly id: string
  readonly name: string
  readonly totalVnd: number
  /** Các dòng số dưới tên. */
  readonly lines: readonly string[]
  /** `null`: kỳ này không xét KPI. */
  readonly kpiAchieved: boolean | null
}

/** Phiên bản mức lương áp dụng cho một kỳ: mới nhất không quá kỳ đó. `rates` mới nhất trước. */
export function rateForPeriod(rates: readonly CompanyPayrollRate[], period: PayrollPeriodKey): CompanyPayrollRate | undefined {
  return rates.find((rate) => comparePayrollPeriod(rate.period, period) <= 0)
}

export function boardPeople(
  board: CompanyPayrollBoard,
  rates: readonly CompanyPayrollRate[],
  t: ReturnType<typeof useT>,
  format: ReturnType<typeof useFormat>,
): readonly BoardPerson[] {
  switch (board.group) {
    case 'driver': {
      const rate = rateForPeriod(rates, board.period)
      const hasKpi = (rate?.group === 'driver' && rate.kpiTargetKg !== null) || board.drivers.some((row) => row.kpiAchieved)
      return board.drivers.map((row) => {
        const lines = [t('payroll.company.driver.figures', { kg: format.weight(row.totalKg), commission: format.currency(row.kgAmountVnd) })]
        if (row.handlingAmountVnd > 0) lines.push(t('payroll.company.driver.handlingLine', { amount: format.currency(row.handlingAmountVnd) }))
        if (row.penaltyVnd > 0) lines.push(t('payroll.company.penaltyLine', { amount: format.currency(row.penaltyVnd), note: row.penaltyNote ?? '' }))
        return { id: row.driverId, name: row.driverName, totalVnd: row.totalSalaryVnd, lines, kpiAchieved: hasKpi ? row.kpiAchieved : null }
      })
    }
    case 'dispatcher': {
      const hasKpi = board.kpiAmountVnd > 0 || board.dispatchers.some((row) => row.kpiAmountVnd > 0)
      return board.dispatchers.map((row) => {
        const lines = [t('payroll.company.dispatcher.figures', { days: format.integer(row.overtimeDays), amount: format.currency(row.overtimeAmountVnd) })]
        if (row.penaltyVnd > 0) lines.push(t('payroll.company.penaltyLine', { amount: format.currency(row.penaltyVnd), note: row.penaltyNote ?? '' }))
        return { id: row.dispatcherId, name: row.dispatcherName, totalVnd: row.totalSalaryVnd, lines, kpiAchieved: hasKpi ? row.kpiAmountVnd > 0 : null }
      })
    }
    case 'warehouse':
      return board.workers.map((row) => {
        const lines = [t('payroll.company.warehouse.figures', { packages: format.integer(row.loadedPackages), kg: format.weight(row.loadedKg) })]
        if (row.penaltyVnd > 0) lines.push(t('payroll.company.penaltyLine', { amount: format.currency(row.penaltyVnd), note: row.penaltyNote ?? '' }))
        return { id: row.workerId, name: row.workerName, totalVnd: row.totalSalaryVnd, lines, kpiAchieved: row.kpiAchieved }
      })
  }
}
