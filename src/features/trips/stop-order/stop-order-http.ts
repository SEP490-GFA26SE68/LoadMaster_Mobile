import { api, ApiError, isApiError, isTransientError, type ApiClient } from '@/data/http'
import { optionalIso, pick, readAllPages, withStatusCode } from '@/lib/office-backend'

import { tripIdOf } from '../trips-http'
import type { StopOrderApi } from './stop-order-api'
import type { ActiveRouteDto, ConfirmStopOrderDto, LivePlansDto, RouteJobDto, RoutePlanSummaryDto } from './stop-order-http-dto'
import {
  loadPlanStateOf,
  ROUTE_OBJECTIVES,
  STOP_ORDER_WARNINGS,
  type RouteFigures,
  type RouteJobStatus,
  type RouteProposal,
  type StopOrderNotice,
  type StopOrderOutcome,
} from './stop-order-model'

/** Máy chủ tính luôn giờ đến trong lượt chốt nên có thể lâu hơn giới hạn chung. Hết giờ thì bấm lại được: cùng thứ tự không đổi gì. */
export const CONFIRM_TIMEOUT_MS = 30_000
/** Nhịp hỏi và thời gian chờ một lần tối ưu tuyến, như bản web. */
export const ROUTE_JOB_POLL_MS = 2_000
export const ROUTE_JOB_TIMEOUT_MS = 15 * 60_000
/** Số lần hỏi hỏng liên tiếp (mất mạng, máy chủ quá tải) trước khi thôi chờ. */
const MAX_POLL_FAILURES = 5
/** Máy chủ không tối ưu tuyến được khi còn điểm chưa có toạ độ */
const UNLOCATED = 'MISSING_STOP_COORDINATES'

type Options = {
  readonly client?: () => ApiClient
  readonly wait?: (ms: number) => Promise<void>
  readonly now?: () => number
}

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Nguồn backend. Endpoint chốt thứ tự, tối ưu tuyến và phương án xếp hàng chỉ nhận mã số chuyến; hai endpoint đọc tuyến nhận mã chuyến. */
export function httpStopOrderApi({ client = api, wait = pause, now = Date.now }: Options = {}): StopOrderApi {
  const routePlans = (tripId: string) => `/api/trips/${encodeURIComponent(tripId)}/route-plans`

  return {
    routeProposals: true,

    // POST /api/trips/{id}/confirm-stop-order
    async confirmStopOrder(tripId, stopIds) {
      const http = client()
      const id = await tripIdOf(http, tripId)
      const body = { stopIds: stopIds.map(Number) }
      return outcomeOf(await withStatusCode(
        http.post<ConfirmStopOrderDto>(`/api/trips/${id}/confirm-stop-order`, { body, timeoutMs: CONFIRM_TIMEOUT_MS }),
        { 404: 'TRIP_NOT_FOUND' },
      ))
    },

    // POST /api/trips/{id}/optimize-route, GET /api/trips/route-optimization-jobs/{jobUuid}
    async optimizeRoute(tripId, onStatus) {
      const http = client()
      const id = await tripIdOf(http, tripId)
      const { jobUuid } = await withStatusCode(http.post<{ jobUuid: string }>(`/api/trips/${id}/optimize-route`), { 404: 'TRIP_NOT_FOUND' }).catch(
        (error: unknown) => {
          throw isApiError(error) && error.code === UNLOCATED ? new ApiError(failureOf(UNLOCATED), { status: error.status }) : error
        },
      )
      await waitForJob(http, jobUuid, { wait, now, onStatus })
    },

    // GET /api/trips/{id}/route-plans/active
    async fetchActiveRoute(tripId) {
      try {
        return figuresOf(await client().get<ActiveRouteDto>(`${routePlans(tripId)}/active`))
      } catch (error) {
        if (isApiError(error) && error.code === 'ROUTE_PLAN_NOT_FOUND') return null
        throw error
      }
    },

    // GET /api/trips/{id}/route-plans
    async fetchRouteProposals(tripId) {
      return proposalsOf(await readAllPages<RoutePlanSummaryDto>(client(), routePlans(tripId)))
    },

    // POST /api/route-plans/{id}/approve
    async approveRouteProposal(proposalId) {
      await client().post(`/api/route-plans/${encodeURIComponent(proposalId)}/approve`)
    },

    // GET /api/trips/{id}/load-plans
    async fetchLoadPlanState(tripId) {
      const http = client()
      const id = await tripIdOf(http, tripId)
      const dto = await http.get<LivePlansDto | null>(`/api/trips/${id}/load-plans`)
      return loadPlanStateOf((dto?.plans ?? []).map((plan) => plan.stale === true))
    },
  }
}

/**
 * Hỏi tới khi máy chủ báo xong. Hỏi trước rồi mới xét hết giờ: điện thoại bị cho ngủ giữa chừng thì lúc thức vẫn hỏi thêm một lần, không báo
 * hết giờ cho một việc đã xong. Mất mạng một lúc không bỏ yêu cầu — máy chủ vẫn đang chạy nó.
 */
async function waitForJob(
  http: ApiClient,
  jobUuid: string,
  { wait, now, onStatus }: Required<Omit<Options, 'client'>> & { readonly onStatus?: ((status: RouteJobStatus) => void) | undefined },
): Promise<void> {
  const deadline = now() + ROUTE_JOB_TIMEOUT_MS
  let shown: RouteJobStatus | undefined
  let failures = 0
  for (;;) {
    const job = await readJob(http, jobUuid).catch((error: unknown) => {
      failures += 1
      if (!isTransientError(error) || failures >= MAX_POLL_FAILURES) throw error
      return null
    })
    if (job !== null) {
      failures = 0
      if (job.status === 'COMPLETED') return
      if (job.status === 'FAILED' || job.status === 'CANCELLED') throw new ApiError(failureOf(job.failureCode))
      const status = job.status === 'RETRY' ? 'RETRY' : 'WAITING'
      if (status !== shown) onStatus?.(status)
      shown = status
    }
    if (now() >= deadline) throw new ApiError('TIMEOUT')
    await wait(ROUTE_JOB_POLL_MS)
  }
}

/** Lý do máy chủ bỏ lần tối ưu, đổi sang mã có câu của app. Mã của dịch vụ bản đồ và mã lạ đều là "chưa tối ưu được, thử lại sau". */
function failureOf(code: string | null | undefined): string {
  if (code === UNLOCATED) return 'ROUTE_STOPS_UNLOCATED'
  return code === 'TRIP_NOT_EDITABLE' || code === 'TRIP_HAS_NO_STOPS' ? code : 'ROUTE_OPTIMIZATION_FAILED'
}

function readJob(http: ApiClient, jobUuid: string): Promise<RouteJobDto> {
  return http.get<RouteJobDto>(`/api/trips/route-optimization-jobs/${encodeURIComponent(jobUuid)}`)
}

function outcomeOf(dto: ConfirmStopOrderDto): StopOrderOutcome {
  return {
    orderChanged: dto.orderChanged === true,
    loadPlansMarkedStale: dto.loadPlansMarkedStale === true,
    routeAvailable: dto.routeAvailable === true,
    stops: (dto.stops ?? []).map((stop) => {
      const plannedArrival = optionalIso(stop.plannedArrival)
      return { stopId: String(stop.stopId), number: stop.stopSequence, ...(plannedArrival === undefined ? {} : { plannedArrival }) }
    }),
    notices: [...new Set((dto.warnings ?? []).map((code): StopOrderNotice => pick(STOP_ORDER_WARNINGS, code) ?? 'OTHER'))],
  }
}

function figuresOf(dto: ActiveRouteDto): RouteFigures {
  return {
    ...(dto.totalDistanceMeters == null ? {} : { distanceKm: dto.totalDistanceMeters / 1000 }),
    ...(dto.totalDurationSeconds == null ? {} : { totalMinutes: Math.round(dto.totalDurationSeconds / 60) }),
  }
}

/**
 * Tuyến của chuyến hết hiệu lực (thêm, bớt điểm, đổi giờ hay kho xuất phát) thì đề xuất từng duyệt còn giữ dấu cũ: chỉ là "Đã duyệt" khi
 * chuyến còn một tuyến đang dùng.
 */
function proposalsOf(rows: readonly RoutePlanSummaryDto[]): RouteProposal[] {
  const routed = rows.some((row) => row.isActive === true)
  return rows.flatMap((row) => {
    if (row.candidateLabel == null) return []
    return [{
      id: String(row.id),
      runId: row.runId ?? String(row.id),
      label: row.candidateLabel,
      objective: pick(ROUTE_OBJECTIVES, row.objective) ?? null,
      stopIds: (row.orderedStops ?? []).map(String),
      ...figuresOf(row),
      ...(row.deadlineMissedCount == null ? {} : { lateStopCount: row.deadlineMissedCount }),
      approved: routed && row.approved === true,
    }]
  })
}
