/** Phần đọc được của `GET /api/trips/{id}/report`. Chỉ lớp dữ liệu của báo cáo import kiểu này. */

type Moment = string | null

export type TripReportDto = {
  readonly tripCode: string
  readonly tripName?: string | null
  readonly vehicleName?: string | null
  readonly licensePlate?: string | null
  readonly driverName?: string | null
  readonly departureTime?: Moment
  readonly completedAt?: Moment
  readonly deliveryMinutes?: number | null
  readonly cancellation?: { readonly reason?: string | null; readonly fromStatus?: string | null; readonly returned?: number | null } | null
  readonly loading?: { readonly startedAt?: Moment; readonly completedAt?: Moment } | null
  readonly overrideReason?: string | null
  readonly stops?: readonly ReportStopDto[] | null
  readonly packages?: {
    readonly total: number
    readonly staged: number
    readonly loaded: number
    readonly damaged: number
    readonly delivered: number
    readonly returned: number
    readonly withIssue: number
  } | null
  readonly verifications?: readonly { readonly step: string; readonly label: number; readonly manual: number }[] | null
  /** Như `verifications` nhưng tách quét QR và gõ mã; máy chủ cũ không trả. */
  readonly verificationMethods?: readonly { readonly step: string; readonly qr: number; readonly code: number; readonly manual: number }[] | null
  readonly manualConfirmations?: readonly ReportManualConfirmDto[] | null
  readonly exceptions?: readonly ReportExceptionDto[] | null
  readonly reroutes?: readonly ReportRerouteDto[] | null
}

export type ReportStopDto = {
  readonly stopId: number
  readonly sequence?: number | null
  readonly name?: string | null
  readonly address?: string | null
  readonly packageCount: number
  readonly unloaded: number
  readonly returned: number
  readonly issues: number
  readonly plannedArrival?: Moment
  readonly actualArrival?: Moment
  readonly completedAt?: Moment
  readonly deadline?: Moment
  readonly plannedStatus?: string | null
  readonly arrivedOnTime?: boolean | null
  readonly completed: boolean
}

export type ReportManualConfirmDto = {
  readonly id: number
  readonly step?: string | null
  readonly packageCode?: string | null
  readonly stopSequence?: number | null
  readonly reason?: string | null
  readonly note?: string | null
  readonly status?: string | null
  readonly requestedBy?: string | null
  readonly requestedAt?: Moment
  readonly decidedBy?: string | null
  readonly decidedAt?: Moment
  readonly decisionNote?: string | null
}

export type ReportExceptionDto = {
  readonly id: number
  readonly type?: string | null
  readonly description?: string | null
  readonly delayMinutes?: number | null
  readonly status?: string | null
  readonly stopNumber?: number | null
  readonly reportedBy?: string | null
  readonly reportedAt?: Moment
  readonly resolvedBy?: string | null
  readonly resolvedAt?: Moment
  readonly resolutionNote?: string | null
}

export type ReportRerouteDto = {
  readonly stopNumber?: number | null
  readonly route?: string | null
  readonly distanceKm?: number | null
  readonly durationMinutes?: number | null
  readonly confirmedAt?: Moment
}
