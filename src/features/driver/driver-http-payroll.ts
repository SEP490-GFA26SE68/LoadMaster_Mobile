import { ApiError } from '@/data/http'

import type { DriverPayrollStatement } from './driver-model'

export type DriverPayrollStatementDto = {
  calculated: boolean
  period: string
  status: 'DRAFT' | 'LOCKED' | null
  baseSalaryVnd: number | null
  totalKg: number | null
  rateVndPerKg: number | null
  kgAmountVnd: number | null
  commissionPercent: number | null
  handlingFeeVndPerKg: number | null
  handlingDriverPercent: number | null
  handlingAmountVnd: number | null
  totalSalaryVnd: number | null
  trips: readonly {
    tripId: number
    tripCode: string | null
    planKg: number
    sharePercent: number
    allocatedKg: number
    kgAmountVnd: number
    handlingAmountVnd: number
    totalAmountVnd: number
  }[] | null
}

export function payrollStatementOf(dto: DriverPayrollStatementDto): DriverPayrollStatement {
  if (!dto.calculated) {
    // Tháng chưa chốt: máy chủ chỉ gửi lương cứng.
    if (dto.baseSalaryVnd !== null && Number.isFinite(dto.baseSalaryVnd)) {
      return { kind: 'baseOnly', period: dto.period, status: dto.status === 'DRAFT' ? 'DRAFT' : null, baseSalaryVnd: dto.baseSalaryVnd }
    }
    return { kind: 'notCalculated', period: dto.period }
  }
  const amounts = [
    dto.baseSalaryVnd, dto.totalKg, dto.rateVndPerKg, dto.kgAmountVnd, dto.commissionPercent,
    dto.handlingFeeVndPerKg, dto.handlingDriverPercent, dto.handlingAmountVnd, dto.totalSalaryVnd,
  ]
  if (dto.status === null || amounts.some((value) => value === null || !Number.isFinite(value))) {
    throw new ApiError('SERVER_ERROR')
  }
  return {
    kind: 'calculated',
    period: dto.period,
    status: dto.status,
    baseSalaryVnd: dto.baseSalaryVnd as number,
    totalKg: dto.totalKg as number,
    kgRateVndPerKg: dto.rateVndPerKg as number,
    commissionPercent: dto.commissionPercent as number,
    kgAmountVnd: dto.kgAmountVnd as number,
    handlingFeeVndPerKg: dto.handlingFeeVndPerKg as number,
    handlingDriverPercent: dto.handlingDriverPercent as number,
    handlingAmountVnd: dto.handlingAmountVnd as number,
    totalSalaryVnd: dto.totalSalaryVnd as number,
    trips: (dto.trips ?? []).map((line) => ({
      tripId: String(line.tripId),
      tripCode: line.tripCode ?? String(line.tripId),
      planKg: line.planKg,
      sharePercent: line.sharePercent,
      allocatedKg: line.allocatedKg,
      kgAmountVnd: line.kgAmountVnd,
      handlingAmountVnd: line.handlingAmountVnd,
      totalAmountVnd: line.totalAmountVnd,
    })),
  }
}
