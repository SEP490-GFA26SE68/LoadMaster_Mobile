import type { DriverPayrollRateInput } from './company-driver-payroll-model'

export type DriverTripSeed = { readonly code: string; readonly kg: number }

/** Chuyến đã giao của một tài xế trong tháng cách tháng này `offset` tháng (−1 là tháng trước). */
type DriverMonthSeed = { readonly driverId: string; readonly offset: number; readonly trips: readonly DriverTripSeed[] }

/** Phiên bản mức lương mẫu bắt đầu từ sáu tháng trước. */
export const DRIVER_RATE_OFFSET = -6

/** Tài xế được 4.000 × 15 % = 600 đ mỗi kg; công ty mẫu không có phí bốc dỡ và KPI. */
export const DRIVER_RATE: Omit<DriverPayrollRateInput, 'period'> = {
  baseSalaryVnd: 8_000_000,
  rateVndPerKg: 4_000,
  commissionPercent: 15,
  handlingFeeVndPerKg: 0,
  handlingDriverPercent: 0,
  kpiTargetKg: null,
  kpiBonusVnd: null,
}

export const DRIVER_TRIP_SEEDS: readonly DriverMonthSeed[] = [
  {
    driverId: 'US-0004',
    offset: 0,
    trips: [
      { code: 'TRIP-2611-01', kg: 1_250 },
      { code: 'TRIP-2611-02', kg: 1_840 },
      { code: 'TRIP-2611-03', kg: 980 },
    ],
  },
  {
    driverId: 'US-0004',
    offset: -1,
    trips: [
      { code: 'TRIP-2610-01', kg: 1_420 },
      { code: 'TRIP-2610-02', kg: 1_100 },
      { code: 'TRIP-2610-03', kg: 2_100 },
      { code: 'TRIP-2610-04', kg: 890 },
      { code: 'TRIP-2610-05', kg: 1_650 },
      { code: 'TRIP-2610-06', kg: 1_320 },
    ],
  },
  { driverId: 'US-0006', offset: 0, trips: [{ code: 'TRIP-2611-04', kg: 2_360 }] },
  {
    driverId: 'US-0006',
    offset: -1,
    trips: [
      { code: 'TRIP-2610-07', kg: 1_975.5 },
      { code: 'TRIP-2610-08', kg: 2_240 },
    ],
  },
  {
    driverId: 'US-0007',
    offset: -1,
    trips: [
      { code: 'TRIP-2610-09', kg: 3_105 },
      { code: 'TRIP-2610-10', kg: 1_480 },
    ],
  },
]

/** Kỳ mẫu: hai tháng trước đã chốt, tháng này là bản nháp vừa tính. */
export const DRIVER_PERIOD_SEEDS = [
  { offset: -2, status: 'LOCKED' },
  { offset: -1, status: 'LOCKED' },
  { offset: 0, status: 'DRAFT' },
] as const
