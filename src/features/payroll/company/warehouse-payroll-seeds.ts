import type { WarehousePayrollRateInput } from './company-warehouse-payroll-model'

type LineSeed = { readonly code: string; readonly day: number; readonly packages: number; readonly kg: number }

/** Chuyến đã xếp của một nhân viên kho trong tháng cách tháng này `offset` tháng (−1 là tháng trước). */
export type LoadSeed = { readonly workerId: string; readonly offset: number; readonly lines: readonly LineSeed[] }

/** Công ty mẫu có bảng lương kho (Long Bình); công ty kia chưa có mức lương nào. */
export const PAYROLL_SEED_COMPANY = 'LOG-001'

/** Phiên bản mức lương mẫu bắt đầu từ sáu tháng trước. */
export const SEED_RATE_OFFSET = -6

export const SEED_RATE: Omit<WarehousePayrollRateInput, 'period'> = {
  baseSalaryVnd: 7_000_000,
  rateVndPerKg: 50,
  kpiTargetKg: 20_000,
  kpiBonusVnd: 500_000,
}

/** Chuyến của tháng này đều ngày mùng 1 để không bao giờ nằm ở tương lai. */
export const LOAD_SEEDS: readonly LoadSeed[] = [
  {
    workerId: 'US-0003',
    offset: -1,
    lines: [
      { code: 'TRIP-2610-11', day: 2, packages: 64, kg: 3_420 },
      { code: 'TRIP-2610-12', day: 5, packages: 120, kg: 5_180.5 },
      { code: 'TRIP-2610-13', day: 9, packages: 48, kg: 2_260 },
      { code: 'TRIP-2610-14', day: 14, packages: 90, kg: 4_105 },
      { code: 'TRIP-2610-15', day: 21, packages: 132, kg: 6_340 },
      { code: 'TRIP-2610-16', day: 27, packages: 36, kg: 1_490 },
    ],
  },
  {
    workerId: 'US-0011',
    offset: -1,
    lines: [
      { code: 'TRIP-2610-13', day: 9, packages: 40, kg: 1_880 },
      { code: 'TRIP-2610-17', day: 18, packages: 75, kg: 3_610 },
      { code: 'TRIP-2610-18', day: 25, packages: 58, kg: 2_745.5 },
    ],
  },
  {
    workerId: 'US-0003',
    offset: 0,
    lines: [
      { code: 'TRIP-2611-01', day: 1, packages: 72, kg: 3_250 },
      { code: 'TRIP-2611-02', day: 1, packages: 41, kg: 1_905.5 },
    ],
  },
  { workerId: 'US-0011', offset: 0, lines: [{ code: 'TRIP-2611-02', day: 1, packages: 38, kg: 1_720 }] },
]

/** Kỳ mẫu: hai tháng trước đã chốt, tháng này là bản nháp vừa tính. */
export const PERIOD_SEEDS = [
  { offset: -2, status: 'LOCKED' },
  { offset: -1, status: 'LOCKED' },
  { offset: 0, status: 'DRAFT' },
] as const
