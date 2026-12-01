import type { Dictionary } from '../types'
import type { payroll as source } from '../vi/payroll'
import { payrollCompany } from './payrollCompany'

export const payroll = {
  title: 'Payroll',
  subtitle: 'Your monthly earnings',
  loading: 'Loading payslip…',
  period: {
    label: '{month}/{year}',
    previous: 'Previous month',
    next: 'Next month',
    currentButton: 'This month',
  },
  status: {
    DRAFT: 'Draft',
    LOCKED: 'Locked',
    UNCALCULATED: 'Not calculated',
  },
  summary: {
    totalLabel: 'Total earnings · {period}',
    trips: 'Trips',
    totalKg: 'Weight',
    draftNotice: 'This payroll period is still a draft and may change before the manager locks it.',
  },
  breakdown: {
    title: 'Earnings breakdown',
    baseSalary: 'Monthly base salary',
    baseSalaryInactiveHint: 'No base salary applied for this period',
    kgAmount: 'Weight pay',
    kgFormula: '{kg} × {rate}/kg',
    commissionFormula: '{kg} × {rate}/kg × {percent}%',
    kpiMonth: 'Monthly KPI',
    kpiProgress: 'Carried {totalKg} of target {targetKg}',
    kpiAchieved: 'Target achieved',
    kpiNotAchieved: 'Target not achieved',
    kpiBonus: 'KPI bonus',
    penalty: 'Penalty',
    penaltyAmount: '−{amount}',
    handlingAmount: 'Self-handling allowance',
    handlingFormula: 'Handling fee {fee}/kg, driver share {percent}',
    commissionAmount: 'Revenue commission',
    total: 'Total earnings',
  },
  trips: {
    title: 'Trip breakdown ({count})',
    empty: 'No completed trips in this period.',
    allocatedKg: 'Weight',
    kgUnit: '{value} kg',
    handlingLabel: 'Handling allowance',
    commissionLabel: 'Commission',
    openDetailHint: 'Open trip details for {code}',
    showMore: {
      one: 'Show {count} more trip',
      other: 'Show {count} more trips',
    },
    showLess: 'Show less',
  },
  uncalculated: {
    title: 'No payslip for {period}',
    description: 'Your manager has not calculated payroll for this period yet, or you have no payroll record for this month.',
    viewPrevious: 'View previous month',
  },
  warehouse: {
    summary: {
      trips: 'Trips',
      packages: 'Packages',
      loadedKg: 'Weight',
    },
    breakdown: {
      loadedAmount: 'Pay by loaded weight',
      kpiProgress: 'Loaded {totalKg} of the {targetKg} target',
    },
    trips: {
      empty: 'You loaded no trips in this period.',
      loadedOn: 'Loaded on {date}',
      packages: '{count} packages',
    },
    uncalculated: {
      DRAFT: 'Payroll for this period is being calculated. Loaded weight, pay by weight and KPI appear once your manager locks the period.',
      LOCKED: 'This period is locked, but you have no payroll record for this month.',
      none: 'Your manager has not calculated warehouse payroll for this period yet.',
      baseSalary: 'Monthly base salary: {amount}',
    },
  },
  dispatcher: {
    uncalculated: {
      DRAFT: 'Payroll for this period is being calculated, but you have no payroll record yet.',
      LOCKED: 'This period is locked, but you have no payroll record for this month.',
      none: 'Your manager has not calculated dispatcher payroll for this period yet.',
    },
  },
  company: payrollCompany,
} satisfies Dictionary<typeof source>
