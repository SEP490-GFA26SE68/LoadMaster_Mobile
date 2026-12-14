import { api, ApiError, currentUserId, type ApiClient } from '@/data/http'

import type { CurrentStopDto, DriverTripDto, DriverTripExceptionDto, RoutePlanDetailDto } from './driver-http-dto'
import { shownStatusOf, tripRowOf } from './driver-http-mapping'
import { stopScreenOf } from './driver-http-stop'
import { copyNames, offlineDesk, type OfflineDesk } from './offline/desk'
import { completing, overlaid, type OutboxItem } from './offline/outbox-model'
import type { Copied } from './offline/read-copies'
import { serverEtaSources, serverTripStops, tripStopsOf, type DriverTripStopsDto, type ServerTripStops } from './driver-http-stop-times'
import { coded, refused } from './driver-http-support'
import type { DriverTripRow, DriverTripScreen, StopKey, TripHead } from './driver-model'

/*
 * Phần đọc của nguồn backend (`driver-http.ts`): giữ lần đọc gần nhất theo người đang đăng nhập và dựng màn của một chuyến. Mọi lần đọc màn
 * cần lúc mất mạng đi qua bản sao trên máy (`offline/read-copies.ts`); điểm giao hiện ra là lần đọc đó cộng các việc còn chờ gửi.
 */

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
  readonly desk?: () => OfflineDesk
}

export type DriverSession = ReturnType<typeof driverSession>

export function driverSession({ client = api, userId = currentUserId, desk = offlineDesk }: HttpDriverDeps) {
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

  /** Bỏ bản sao của những chuyến không còn chạy; danh sách chuyến và việc máy chủ làm được thì giữ. */
  function keepCopiesOf(dtos: readonly DriverTripDto[]) {
    const running = new Set(dtos.filter((dto) => dto.status !== 'DELIVERED').map((dto) => String(dto.tripId)))
    const always: readonly string[] = [copyNames.trips, copyNames.support]
    desk().copies.keep((name) => always.includes(name) || running.has(name.slice(name.indexOf('-') + 1)))
  }

  // GET /api/driver/trips
  async function listTrips(): Promise<Copied<readonly DriverTripDto[]>> {
    const read = await desk().copies.through(
      copyNames.trips,
      async () => (await client().get<readonly DriverTripDto[] | null>('/api/driver/trips', { query: { driverId: driverId() } })) ?? [],
    )
    const dtos = read.value
    if (read.savedAt === undefined) keepCopiesOf(dtos)
    const { trips } = mine()
    trips.clear()
    for (const dto of dtos) {
      const status = shownStatusOf(dto)
      if (status !== undefined) trips.set(String(dto.tripId), tripRowOf(dto, status))
    }
    return read
  }

  // GET /api/driver/trips/{id}/current-stop
  async function currentStop(tripId: string): Promise<Copied<CurrentStopDto>> {
    const read = await desk().copies.through(copyNames.stop(tripId), () =>
      client().get<CurrentStopDto>(`/api/driver/trips/${encodeURIComponent(tripId)}/current-stop`),
    )
    mine().stops.set(tripId, read.value)
    return read
  }

  const pendingOf = (tripId: string): readonly OutboxItem[] => desk().outbox.list().filter((item) => item.tripId === tripId)

  /** Điểm `stop` theo lần đọc gần nhất, kể cả việc còn chờ gửi; đọc lại khi chưa có hoặc điểm hiện tại đã khác. */
  async function stopOf(tripId: string, stop: StopKey): Promise<CurrentStopDto> {
    const cached = mine().stops.get(tripId)
    const dto = cached !== undefined && String(cached.stopId) === stop.ref ? cached : (await currentStop(tripId)).value
    return overlaid(dto, pendingOf(tripId)).dto
  }

  // GET /api/trips/{id}/route-plans/active — bản đồ / chỉ dẫn; không có thì màn điểm giao vẫn mở, không vẽ tuyến
  async function activePlan(tripId: string): Promise<RoutePlanDetailDto | null> {
    try {
      const read = await desk().copies.through(copyNames.plan(tripId), () =>
        client().get<RoutePlanDetailDto>(`/api/trips/${encodeURIComponent(tripId)}/route-plans/active`),
      )
      return read.value
    } catch {
      return null
    }
  }

  // GET /api/driver/trips/{id}/stops — giờ đến và hạn giao; không đọc được thì màn không có phần giờ
  async function stopTimes(tripId: string): Promise<ServerTripStops | null> {
    try {
      const read = await desk().copies.through(copyNames.times(tripId), () =>
        client().get<DriverTripStopsDto>(`/api/driver/trips/${encodeURIComponent(tripId)}/stops`),
      )
      return tripStopsOf(read.value)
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
    if (desk().enabled() && !desk().copies.reachable()) return false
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
    const list = await listTrips()
    const dto = list.value.find((entry) => String(entry.tripId) === tripId)
    const trip = headOf(tripId)
    if (dto?.status === 'DELIVERED') return { kind: 'completed', trip, summary: undefined }
    if (dto?.status !== 'IN_TRANSIT') throw notInTransit(tripId)
    const cached = mine().plans.get(tripId)
    const withinWindow = cached !== undefined && Date.now() - cached.at < ROUTE_REUSE_MS
    const listedVersion = dto.planVersion
    const cachedVersion = cached?.plan.planVersion
    const versionChanged =
      listedVersion != null && cachedVersion != null && listedVersion !== cachedVersion
    const trafficOpen = openRerouteException(tripId)
    // Chưa chắc reusable (TRAFFIC / đổi điểm): bắt đầu đọc tuyến song song với điểm hiện tại khi cache đã hết hạn.
    const started = withinWindow ? null : activePlan(tripId)
    const times = stopTimes(tripId)
    const before = pendingOf(tripId)
    let stop: Copied<CurrentStopDto>
    try {
      stop = await currentStop(tripId)
    } catch (error) {
      // Chuyến vừa bị xoá ở máy chủ giữa hai lượt đọc
      if (coded(error, 'TRIP_NOT_FOUND')) throw notInTransit(tripId, 404)
      // Chuyến đang vận chuyển mà không còn điểm nào chưa hoàn tất: chuyến không có điểm giao
      if (refused(error, 404, 'NO_PENDING_DELIVERY_STOP')) return { kind: 'noStops', trip }
      throw error
    }
    // Việc gửi xong giữa lúc đọc vẫn áp: điểm vừa đọc có thể là của trước khi máy chủ nhận việc đó
    const pending = [...new Map([...before, ...pendingOf(tripId)].map((item) => [item.id, item])).values()]
    if (completing(pending, String(stop.value.stopId))) return { kind: 'queuedStop', trip, stopName: stop.value.stopName ?? '' }
    const shown = overlaid(stop.value, pending)
    const forceFresh = (await trafficOpen) || versionChanged
    const reusable =
      !forceFresh && cached !== undefined && cached.stopId === stop.value.stopId && withinWindow
    // TRAFFIC/ACCIDENT/ROAD_CONSTRUCTION mở, planVersion trên danh sách chuyến tăng, đổi điểm, hoặc hết hạn: GET lại polyline mới.
    const early = reusable ? null : (started ?? activePlan(tripId))
    const plan = await routeOf(tripId, stop.value, early)
    const screen = stopScreenOf(shown.dto, dto.stopCount ?? 0, plan, await times, shown.queued)
    const savedAt = stop.savedAt ?? list.savedAt
    return { kind: 'stop', trip, screen, ...(savedAt === undefined ? {} : { savedAt }) }
  }

  return { client, userId, desk, mine, driverId, notInTransit, listTrips, stopOf, activePlan, withStops, fetchTripScreen }
}
