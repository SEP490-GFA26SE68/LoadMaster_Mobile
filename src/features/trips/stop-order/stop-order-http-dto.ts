/** `data` của `POST /api/trips/{id}/confirm-stop-order`; `plannedArrival` là giờ Việt Nam không múi giờ. */
export type ConfirmStopOrderDto = {
  readonly orderChanged?: boolean | null
  readonly loadPlansMarkedStale?: boolean | null
  readonly routeAvailable?: boolean | null
  readonly stops?: readonly { readonly stopId: number; readonly stopSequence: number; readonly plannedArrival?: string | null }[] | null
  readonly warnings?: readonly string[] | null
}

export type RouteJobDto = {
  readonly jobUuid?: string
  readonly status: string
  readonly failureCode?: string | null
}

type RouteFiguresDto = { readonly totalDistanceMeters?: number | null; readonly totalDurationSeconds?: number | null }

/** `GET /api/trips/{id}/route-plans/active`; các chặng không dùng ở app. */
export type ActiveRouteDto = RouteFiguresDto

/** Một dòng của `GET /api/trips/{id}/route-plans`. Bản không nhãn là tuyến máy chủ tính cho thứ tự đã chốt, hay bản đổi đường khi xe đang chạy. */
export type RoutePlanSummaryDto = RouteFiguresDto & {
  readonly id: number
  readonly isActive?: boolean | null
  readonly runId?: string | null
  readonly candidateLabel?: string | null
  readonly objective?: string | null
  readonly approved?: boolean | null
  readonly orderedStops?: readonly number[] | null
  readonly deadlineMissedCount?: number | null
}

/** Phần của `GET /api/trips/{id}/load-plans` cần để biết còn phương án xếp hàng nào dùng được. */
export type LivePlansDto = { readonly plans?: readonly { readonly stale?: boolean | null }[] | null }
