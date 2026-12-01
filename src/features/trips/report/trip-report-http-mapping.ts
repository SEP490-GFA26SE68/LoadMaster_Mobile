import { REROUTE_ROUTES, type DeadlineStatus } from '@/domain/routing'
import { MANUAL_CONFIRM_REASONS, TRIP_EXCEPTION_STATUSES, TRIP_EXCEPTION_TYPES, type ManualConfirmStatus, type VerifyContext } from '@/lib/mock-db'
import { optionalIso, pick } from '@/lib/office-backend'

import type { ReportExceptionDto, ReportManualConfirmDto, ReportRerouteDto, ReportStopDto, TripReportDto } from './trip-report-http-dto'
import type { ReportException, ReportManualConfirm, ReportReroute, ReportStop, ReportVerification, TripReport } from './trip-report-model'

const STEPS: readonly VerifyContext[] = ['STAGING', 'LOADING', 'UNLOADING']
const PLANNED_STATUS: Readonly<Record<string, DeadlineStatus>> = { ON_TIME: 'OK', AT_RISK: 'AT_RISK', MISSED: 'MISSED' }
const CONFIRM_STATUS: Readonly<Record<string, ManualConfirmStatus>> = {
  PENDING: 'MANUAL_PENDING',
  APPROVED: 'MANUAL_APPROVED',
  REJECTED: 'MANUAL_REJECTED',
}

/** Mã của máy chủ mà app chưa biết không làm hỏng màn: mức hạn lạ là chưa có, loại sự cố lạ là "Khác", bước lạ bị bỏ. */
export function tripReportOf(dto: TripReportDto): TripReport {
  return {
    tripCode: dto.tripCode,
    tripName: textOf(dto.tripName),
    vehicleName: textOf(dto.vehicleName),
    vehiclePlate: textOf(dto.licensePlate),
    driverName: textOf(dto.driverName) || null,
    plannedDeparture: momentOf(dto.departureTime),
    completedAt: momentOf(dto.completedAt),
    deliveryMinutes: dto.deliveryMinutes ?? null,
    cancellation: cancellationOf(dto),
    loading: dto.loading ? { startedAt: momentOf(dto.loading.startedAt), completedAt: momentOf(dto.loading.completedAt) } : null,
    overrideReason: textOf(dto.overrideReason) || null,
    stops: (dto.stops ?? []).map(stopOf).sort((a, b) => a.number - b.number),
    packages: dto.packages ?? null,
    verifications: verificationsOf(dto),
    manualConfirms: (dto.manualConfirmations ?? []).map(manualConfirmOf),
    exceptions: (dto.exceptions ?? []).map(exceptionOf),
    reroutes: (dto.reroutes ?? []).flatMap(rerouteOf),
  }
}

function cancellationOf({ cancellation }: TripReportDto): TripReport['cancellation'] {
  if (!cancellation) return null
  return { reason: textOf(cancellation.reason), inTransit: cancellation.fromStatus === 'IN_TRANSIT', returned: cancellation.returned ?? null }
}

function stopOf(dto: ReportStopDto, index: number): ReportStop {
  return {
    id: String(dto.stopId),
    number: dto.sequence ?? index + 1,
    name: textOf(dto.name),
    address: textOf(dto.address),
    planned: dto.packageCount,
    unloaded: dto.unloaded,
    returned: dto.returned,
    issues: dto.issues,
    plannedEta: momentOf(dto.plannedArrival),
    arrivedAt: momentOf(dto.actualArrival),
    deadline: momentOf(dto.deadline),
    plannedStatus: PLANNED_STATUS[dto.plannedStatus ?? ''] ?? null,
    arrivedOnTime: dto.arrivedOnTime ?? null,
    completed: dto.completed,
    completedAt: momentOf(dto.completedAt),
  }
}

function verificationsOf(dto: TripReportDto): ReportVerification[] {
  const rows = dto.verificationMethods
    ? dto.verificationMethods.map((row) => ({ step: row.step, label: row.qr + row.code, qr: row.qr, code: row.code, manual: row.manual }))
    : (dto.verifications ?? []).map((row) => ({ step: row.step, label: row.label, qr: null, code: null, manual: row.manual }))
  return rows.flatMap((row) => {
    const step = pick(STEPS, row.step)
    return step === undefined ? [] : [{ ...row, step }]
  })
}

function manualConfirmOf(dto: ReportManualConfirmDto): ReportManualConfirm {
  return {
    id: String(dto.id),
    step: pick(STEPS, dto.step) ?? null,
    packageCode: textOf(dto.packageCode),
    stopNumber: dto.stopSequence ?? null,
    reason: pick(MANUAL_CONFIRM_REASONS, dto.reason) ?? null,
    note: textOf(dto.note),
    status: CONFIRM_STATUS[dto.status ?? ''] ?? 'MANUAL_PENDING',
    requestedBy: textOf(dto.requestedBy),
    requestedAt: momentOf(dto.requestedAt),
    decidedBy: textOf(dto.decidedBy),
    decidedAt: momentOf(dto.decidedAt),
    decisionNote: textOf(dto.decisionNote),
  }
}

function exceptionOf(dto: ReportExceptionDto): ReportException {
  return {
    id: String(dto.id),
    type: pick(TRIP_EXCEPTION_TYPES, dto.type) ?? 'OTHER',
    description: textOf(dto.description),
    delayMinutes: dto.delayMinutes ?? 0,
    status: pick(TRIP_EXCEPTION_STATUSES, dto.status) ?? 'OPEN',
    stopNumber: dto.stopNumber ?? null,
    reportedBy: textOf(dto.reportedBy),
    reportedAt: momentOf(dto.reportedAt),
    resolvedBy: textOf(dto.resolvedBy),
    resolvedAt: momentOf(dto.resolvedAt),
    resolutionNote: textOf(dto.resolutionNote),
  }
}

/** Tuyến thiếu một số, hoặc thuộc loại app chưa biết, thì bỏ cả dòng: không điền 0 thay số máy chủ không trả. */
function rerouteOf(dto: ReportRerouteDto): ReportReroute[] {
  const confirmedAt = momentOf(dto.confirmedAt)
  const route = pick(REROUTE_ROUTES, dto.route)
  const { stopNumber, distanceKm, durationMinutes } = dto
  if (confirmedAt === null || stopNumber == null || route === undefined || distanceKm == null || durationMinutes == null) return []
  return [{ stopNumber, route, distanceKm, durationMinutes, confirmedAt }]
}

function textOf(value: string | null | undefined): string {
  return value?.trim() ?? ''
}

function momentOf(value: string | null | undefined): string | null {
  return optionalIso(value) ?? null
}
