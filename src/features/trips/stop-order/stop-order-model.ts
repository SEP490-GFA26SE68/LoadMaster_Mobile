/** Lý do máy chủ chốt được thứ tự mà chưa tính được quãng đường và giờ đến. */
export const STOP_ORDER_WARNINGS = ['MISSING_STOP_COORDINATES', 'ROUTE_SERVICE_UNAVAILABLE'] as const

/** Như trên, cộng `OTHER`: mã app chưa biết, hoặc mở lại màn sau khi chốt nên không còn mã nào. Màn nói một câu chung, không in mã. */
export type StopOrderNotice = (typeof STOP_ORDER_WARNINGS)[number] | 'OTHER'

/** Một điểm sau khi chốt; chưa tính được giờ đến thì vắng, không phải 0. */
export type ConfirmedStop = { readonly stopId: string; readonly number: number; readonly plannedArrival?: string }

/** Kết quả chốt thứ tự điểm giao. Chưa có tuyến (`routeAvailable: false`) vẫn là chốt xong. */
export type StopOrderOutcome = {
  /** Khác thứ tự đang lưu trước lúc chốt. */
  readonly orderChanged: boolean
  /** Có phương án xếp hàng vừa thành lỗi thời. */
  readonly loadPlansMarkedStale: boolean
  /** Có quãng đường và giờ đến cho đúng thứ tự này. */
  readonly routeAvailable: boolean
  readonly stops: readonly ConfirmedStop[]
  readonly notices: readonly StopOrderNotice[]
}

/** Số của tuyến đang dùng; số nào nguồn không có thì vắng. */
export type RouteFigures = { readonly distanceKm?: number; readonly totalMinutes?: number }

/** Một đề xuất tuyến của một lần tối ưu: chỉ là đề xuất tới khi có người duyệt. */
export type RouteProposal = RouteFigures & {
  readonly id: string
  /** Lần tối ưu đã sinh ra đề xuất. */
  readonly runId: string
  /** A · B · C. */
  readonly label: string
  readonly objective: RouteObjective | null
  readonly stopIds: readonly string[]
  /** Số điểm tới sau hạn; nguồn không đếm thì vắng. */
  readonly lateStopCount?: number
  /** Đang là tuyến của chuyến. */
  readonly approved: boolean
}

export const ROUTE_OBJECTIVES = ['SHORTEST', 'AVOID_CONGESTION', 'DEADLINE_FIRST'] as const
export type RouteObjective = (typeof ROUTE_OBJECTIVES)[number]

/** `RETRY`: dịch vụ bản đồ lỗi, máy chủ giữ yêu cầu và tự chạy lại. */
export type RouteJobStatus = 'WAITING' | 'RETRY'
