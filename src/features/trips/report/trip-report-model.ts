import type { DeadlineStatus, RerouteRoute } from '@/domain/routing'
import type { ManualConfirmReason, ManualConfirmStatus, TripExceptionStatus, TripExceptionType, VerifyContext } from '@/lib/mock-db'

/** Báo cáo của một chuyến đã giao hoặc bị huỷ lúc đang vận chuyển. Số nào máy chủ không trả là `null` và màn bỏ dòng đó. */
export type TripReport = {
  readonly tripCode: string
  readonly tripName: string
  readonly vehicleName: string
  readonly vehiclePlate: string
  readonly driverName: string | null
  readonly plannedDeparture: string | null
  readonly completedAt: string | null
  /** Phút từ lúc xe rời kho tới khi hoàn tất điểm cuối; chuyến cũ không ghi giờ rời kho là `null`. */
  readonly deliveryMinutes: number | null
  readonly cancellation: { readonly reason: string; readonly inTransit: boolean; readonly returned: number | null } | null
  readonly loading: { readonly startedAt: string | null; readonly completedAt: string | null } | null
  readonly overrideReason: string | null
  readonly stops: readonly ReportStop[]
  readonly packages: ReportPackages | null
  readonly verifications: readonly ReportVerification[]
  readonly manualConfirms: readonly ReportManualConfirm[]
  readonly exceptions: readonly ReportException[]
  readonly reroutes: readonly ReportReroute[]
}

export type ReportPackages = {
  readonly total: number
  readonly staged: number
  readonly loaded: number
  readonly damaged: number
  readonly delivered: number
  readonly returned: number
  readonly withIssue: number
}

export type ReportStop = {
  readonly id: string
  readonly number: number
  readonly name: string
  readonly address: string
  readonly planned: number
  readonly unloaded: number
  readonly returned: number
  readonly issues: number
  readonly plannedEta: string | null
  readonly arrivedAt: string | null
  readonly deadline: string | null
  /** Mức hạn theo tuyến; màn chỉ dùng khi xe chưa tới điểm. */
  readonly plannedStatus: DeadlineStatus | null
  readonly arrivedOnTime: boolean | null
  readonly completed: boolean
  readonly completedAt: string | null
}

/** Cách đối chiếu kiện ở một bước. Máy chủ cũ chỉ đếm "bằng nhãn": `qr` và `code` là `null`. */
export type ReportVerification = {
  readonly step: VerifyContext
  readonly label: number
  readonly qr: number | null
  readonly code: number | null
  readonly manual: number
}

export type ReportManualConfirm = {
  readonly id: string
  readonly step: VerifyContext | null
  readonly packageCode: string
  readonly stopNumber: number | null
  readonly reason: ManualConfirmReason | null
  readonly note: string
  readonly status: ManualConfirmStatus
  readonly requestedBy: string
  readonly requestedAt: string | null
  readonly decidedBy: string
  readonly decidedAt: string | null
  readonly decisionNote: string
}

export type ReportException = {
  readonly id: string
  readonly type: TripExceptionType
  readonly description: string
  readonly delayMinutes: number
  readonly status: TripExceptionStatus
  readonly stopNumber: number | null
  readonly reportedBy: string
  readonly reportedAt: string | null
  readonly resolvedBy: string
  readonly resolvedAt: string | null
  readonly resolutionNote: string
}

/** Tuyến đã đổi khi xe đang chạy. Quãng đường và thời gian là ước lượng theo hệ số cố định nên màn kèm MOCK RESULT. */
export type ReportReroute = {
  readonly stopNumber: number
  readonly route: RerouteRoute
  readonly distanceKm: number
  readonly durationMinutes: number
  readonly confirmedAt: string
}
