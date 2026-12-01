import { api, ApiError, currentUserId, type ApiClient } from '@/data/http'

import type { CurrentStopDto, DriverTripDto, DriverTripExceptionDto, RoutePlanDetailDto } from './driver-http-dto'
import { shownStatusOf, tripRowOf } from './driver-http-mapping'
import { stopScreenOf } from './driver-http-stop'
import { serverEtaSources, serverTripStops, tripStopsOf, type DriverTripStopsDto, type ServerTripStops } from './driver-http-stop-times'
import { coded, refused } from './driver-http-support'
import type { DriverTripRow, DriverTripScreen, StopKey, TripHead } from './driver-model'

/* Phần đọc của nguồn backend (`driver-http.ts`): giữ lần đọc gần nhất theo người đang đăng nhập và dựng màn của một chuyến. */

type Memory = {
  /** Chuyến của lần đọc danh sách gần nhất, theo mã dùng trên route. */
  readonly trips: Map<string, DriverTripRow>
  /** Điểm hiện tại của lần đọc gần nhất theo chuyến: để đổi mã quét được thành mã kiện. */
  readonly stops: Map<string, CurrentStopDto>
  /** Tuyến đang đi theo chuyến, kèm điểm hiện tại và lúc đọc. Không dùng lại khi dispatcher đổi planVersion hoặc còn sự cố TRAFFIC. */
  readonly plans: Map<string, { readonly plan: RoutePlanDetailDto; readonly stopId: number; readonly at: number }>
}

const emptyMemory = (): Memory => ({ trips: new Map(), stops: new Map(), plans: new Map() })

/**
 * Cửa sổ dùng lại tuyến khi điểm hiện tại chưa đổi — chỉ khi planVersion không đổi và không còn sự cố TRAFFIC mở.
 * Dispatcher confirm reroute có thể nằm trong cửa sổ này: lần đọc sau phải GET lại.
 */
export const ROUTE_REUSE_MS = 5 * 60_000

const REROUTE_EXCEPTION_TYPES = new Set(['TRAFFIC', 'ACCIDENT', 'ROAD_CONSTRUCTION'])

export type HttpDriverDeps = {
  readonly client?: () => ApiClient
  readonly userId?: () => string | null
}

export type DriverSession = ReturnType<typeof driverSession>

export function driverSession({ client = api, userId = currentUserId }: HttpDriverDeps) {
  let owner: string | null = null
  let memory = emptyMemory()

  /** Lần đọc gần nhất thuộc về người đang đăng nhập: đổi người là quên hết. */
  function mine(): Memory {
    const id = userId()
    if (id !== owner) {
      owner = id
      memory = emptyMemory()
    }
    return memory
  }

  /** Endpoint của tài xế lọc theo mã tài xế ở tham số; không có thì backend trả chuyến của mọi tài xế — không bao giờ gọi thiếu. */
  function driverId(): string {
    const id = userId()
    if (id === null) throw new ApiError('UNAUTHENTICATED')
    return id
  }

  function headOf(tripId: string): TripHead {
    return { id: tripId, code: mine().trips.get(tripId)?.code ?? tripId, name: undefined }
  }

  const notInTransit = (tripId: string, status?: number) => new ApiError('TRIP_NOT_IN_TRANSIT', { status, params: { tripId: headOf(tripId).code } })

  // GET /api/driver/trips
  async function listTrips(): Promise<DriverTripDto[]> {
    const dtos = (await client().get<readonly DriverTripDto[] | null>('/api/driver/trips', { query: { driverId: driverId() } })) ?? []
    const { trips } = mine()
    trips.clear()
    for (const dto of dtos) {
      const status = shownStatusOf(dto)
      if (status !== undefined) trips.set(String(dto.tripId), tripRowOf(dto, status))
    }
    return [...dtos]
  }

  // GET /api/driver/trips/{id}/current-stop
  async function currentStop(tripId: string): Promise<CurrentStopDto> {
    const dto = await client().get<CurrentStopDto>(`/api/driver/trips/${encodeURIComponent(tripId)}/current-stop`)
    mine().stops.set(tripId, dto)
    return dto
  }

  /** Điểm `stop` theo lần đọc gần nhất; đọc lại khi chưa có hoặc điểm hiện tại đã khác. */
  async function stopOf(tripId: string, stop: StopKey): Promise<CurrentStopDto> {
    const cached = mine().stops.get(tripId)
    return cached !== undefined && String(cached.stopId) === stop.ref ? cached : currentStop(tripId)
  }

  // GET /api/trips/{id}/route-plans/active — bản đồ / chỉ dẫn; không có thì màn điểm giao vẫn mở, không vẽ tuyến
  async function activePlan(tripId: string): Promise<RoutePlanDetailDto | null> {
    try {
      return await client().get<RoutePlanDetailDto>(`/api/trips/${encodeURIComponent(tripId)}/route-plans/active`)
    } catch {
      return null
    }
  }

  // GET /api/driver/trips/{id}/stops — giờ đến và hạn giao; không đọc được thì màn không có phần giờ
  async function stopTimes(tripId: string): Promise<ServerTripStops | null> {
    try {
      return tripStopsOf(await client().get<DriverTripStopsDto>(`/api/driver/trips/${encodeURIComponent(tripId)}/stops`))
    } catch {
      return null
    }
  }

  /** Thẻ chuyến kèm các điểm, giờ đến và hạn giao theo máy chủ (như `ServerMyTripStops` của web); không đọc được thì thẻ không có điểm. */
  async function withStops(row: DriverTripRow): Promise<DriverTripRow> {
    const times = await stopTimes(row.id)
    if (times === null || times.stops.length === 0) return row
    const stops = serverTripStops(times)
    return { ...row, stops, etaSources: serverEtaSources(stops), etaFromServer: true }
  }

  async function openRerouteException(tripId: string): Promise<boolean> {
    try {
      const list = await client().get<readonly DriverTripExceptionDto[]>(`/api/driver/trips/${encodeURIComponent(tripId)}/exceptions`)
      return (list ?? []).some(
        (item) =>
          (item.status === 'OPEN' || item.status === 'ESCALATED') &&
          typeof item.type === 'string' &&
          REROUTE_EXCEPTION_TYPES.has(item.type),
      )
    } catch {
      return false
    }
  }

  /**
   * Tuyến cho điểm `stop`: dùng lại lần đọc trước khi vẫn là điểm đó, chưa quá `ROUTE_REUSE_MS`, và không có sự cố kẹt xe đang mở.
   * `planVersion` đổi thì `early` khác null (đã GET). Đọc lỗi không giữ lại — lần sau đọc tiếp.
   */
  async function routeOf(
    tripId: string,
    stop: CurrentStopDto,
    early: Promise<RoutePlanDetailDto | null> | null,
  ): Promise<RoutePlanDetailDto | null> {
    const cached = mine().plans.get(tripId)
    if (early === null && cached !== undefined && cached.stopId === stop.stopId) return cached.plan
    const plan = await (early ?? activePlan(tripId))
    if (plan === null) mine().plans.delete(tripId)
    else mine().plans.set(tripId, { plan, stopId: stop.stopId, at: Date.now() })
    return plan
  }

  /**
   * Chỉ mở chuyến có trong danh sách của chính tài xế (backend đọc điểm hiện tại của chuyến nào cũng được), nên đọc danh sách trước: chuyến
   * đã giao mở màn tổng kết (backend chưa có số liệu tổng kết); chuyến chưa rời kho, đã huỷ hay không còn của mình thì không mở.
   */
  async function fetchTripScreen(tripId: string): Promise<DriverTripScreen> {
    const dto = (await listTrips()).find((entry) => String(entry.tripId) === tripId)
    const trip = headOf(tripId)
    if (dto?.status === 'DELIVERED') return { kind: 'completed', trip, summary: undefined }
    if (dto?.status !== 'IN_TRANSIT') throw notInTransit(tripId)
    const cached = mine().plans.get(tripId)
    const withinWindow = cached !== undefined && Date.now() - cached.at < ROUTE_REUSE_MS
    const trafficOpen = openRerouteException(tripId)
    // Chưa chắc reusable (TRAFFIC / đổi điểm): bắt đầu đọc tuyến song song với điểm hiện tại khi cache đã hết hạn.
    const started = withinWindow ? null : activePlan(tripId)
    const times = stopTimes(tripId)
    let stop: CurrentStopDto
    try {
      stop = await currentStop(tripId)
    } catch (error) {
      // Chuyến vừa bị xoá ở máy chủ giữa hai lượt đọc
      if (coded(error, 'TRIP_NOT_FOUND')) throw notInTransit(tripId, 404)
      // Chuyến đang vận chuyển mà không còn điểm nào chưa hoàn tất: chuyến không có điểm giao
      if (refused(error, 404, 'NO_PENDING_DELIVERY_STOP')) return { kind: 'noStops', trip }
      throw error
    }
    const forceFresh = await trafficOpen
    const reusable =
      !forceFresh && cached !== undefined && cached.stopId === stop.stopId && withinWindow
    // TRAFFIC/ACCIDENT/ROAD_CONSTRUCTION mở, đổi điểm, hoặc hết hạn: GET lại để polyline khớp planVersion dispatcher vừa confirm.
    const early = reusable ? null : (started ?? activePlan(tripId))
    return { kind: 'stop', trip, screen: stopScreenOf(stop, dto.stopCount ?? 0, await routeOf(tripId, stop, early), await times) }
  }

  return { client, userId, mine, driverId, notInTransit, listTrips, stopOf, activePlan, withStops, fetchTripScreen }
}
