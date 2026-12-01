import { ApiError } from '@/data/http'
import { pathFromEncodedPolylines } from '@/domain/routing/polyline'
import { driverNotificationsOf, fetchServerNotifications, markServerNotificationsRead } from '@/features/bell/server-notifications'

import type { DriverApi } from './driver-api'
import { openTripOf, tripClaimOf } from './driver-http-claims'
import type { DriverTripDetailDto, DriverTripExceptionDto, LocationPointDto, OpenTripDto, TripClaimDto } from './driver-http-dto'
import { deliveredHistoryOf, myTripsOf, tripDetailOf } from './driver-http-mapping'
import { payrollStatementOf, type DriverPayrollStatementDto } from './driver-http-payroll'
import { driverSession, type HttpDriverDeps } from './driver-http-session'
import { stopWrites } from './driver-http-stop-writes'
import { driverOffline } from './offline/driver-offline'
import { coded, HTTP_DRIVER_CAPABILITIES, refused, SERVER_REFRESH_MS, supportOf } from './driver-http-support'
import type { DriverTripClaim, DriverTripDetail, DriverTripException, OpenTrip } from './driver-model'

export { ROUTE_REUSE_MS } from './driver-http-session'

/*
 * Nguồn backend của màn tài xế (như `driver-backend-api.ts` của web): "Chuyến của tôi", xuất phát ở thẻ chuyến, "Đã đến", dỡ (quét / gõ mã
 * hoặc xác nhận tay), sự cố theo kiện, sự cố trên đường, hoàn tất điểm, vị trí điện thoại. Giờ đến và tiến
 * độ từng kiện đọc lại từ `current-stop` sau mỗi lệnh ghi; adapter giữ lần đọc gần nhất (để đổi mã quét được thành mã kiện), theo người
 * đang đăng nhập. Máy chủ nhận được việc gửi lại sau (`offlineReplay`) thì lần đọc gần nhất còn nằm trên máy và việc ở điểm giao lúc mất
 * mạng vào hàng chờ (`offline/`). Thông báo đọc chuông của máy chủ (máy chủ giữ "đã đọc").
 *
 * Lỗi ném bằng `AppException` mang tên `ErrorCode` trong phong bì: mã có câu ở `backendErrors` thì giữ nguyên; vài mã đổi sang câu nêu mã
 * kiện hay tên điểm. Backend cũ trả lỗi không kèm mã: mỗi lệnh đọc theo mã HTTP.
 */

export function httpDriverApi(deps: HttpDriverDeps = {}): DriverApi {
  const session = driverSession(deps)
  const { client, userId, desk, driverId, notInTransit, listTrips, activePlan, withStops, fetchTripScreen } = session

  return {
    capabilities: HTTP_DRIVER_CAPABILITIES,
    ...stopWrites(session),
    offline: driverOffline(session, desk()),

    // GET /api/driver/capabilities
    fetchSupport: () => desk().support(() => supportOf(client())),

    async fetchMyTrips() {
      const { value: dtos, savedAt } = await listTrips()
      const all = myTripsOf(dtos)
      // Chuyến đang chạy và chuyến xếp xong chờ xuất phát có danh sách điểm (như web); nhóm khác chưa có việc ở từng điểm
      const [inTransit, loaded] = await Promise.all([Promise.all(all.inTransit.map(withStops)), Promise.all(all.loaded.map(withStops))])
      const groups = { ...all, inTransit, loaded }
      const history = deliveredHistoryOf(dtos)
      const active = groups.inTransit.length + groups.loaded.length + groups.preparing.length > 0
      return { groups, history, refreshMs: active ? SERVER_REFRESH_MS : null, ...(savedAt === undefined ? {} : { savedAt }) }
    },

    // GET /api/driver/trips/{id}/detail
    async fetchTripDetail(tripId: string): Promise<DriverTripDetail> {
      const detail = tripDetailOf(await client().get<DriverTripDetailDto>(`/api/driver/trips/${encodeURIComponent(tripId)}/detail`))
      try {
        const plan = await activePlan(tripId)
        if (plan?.legs && plan.legs.length > 0) {
          const ordered = [...plan.legs].sort((a, b) => a.legSequence - b.legSequence)
          const path = pathFromEncodedPolylines(ordered.map((l) => l.polyline))
          if (path.length > 0) {
            return { ...detail, path }
          }
        }
      } catch {
        // activePlan is optional
      }
      return detail
    },

    async fetchPayroll(period) {
      driverId()
      return payrollStatementOf(await client().get<DriverPayrollStatementDto>('/api/driver/payroll', { query: { period } }))
    },

    fetchTripScreen,

    // POST /api/driver/trips/{id}/start
    async startDelivery(tripId) {
      try {
        await client().post(`/api/driver/trips/${encodeURIComponent(tripId)}/start`)
      } catch (error) {
        // Kho chưa xếp xong (thẻ đã mờ nút, nhưng kho có thể vừa mở lại phiên xếp)
        if (refused(error, 409, 'LOADING_NOT_COMPLETED')) throw new ApiError('LOADING_NOT_COMPLETED', { status: 409 })
        throw error
      }
    },

    // POST /api/driver/location
    async postLocation(tripId, { lat, lng, speedKmh, heading }) {
      try {
        const point = await client().post<LocationPointDto>('/api/driver/location', { body: { tripId, lat, lng, speedKmh, heading } })
        return { recordedAt: point.recordedAt }
      } catch (error) {
        // Chuyến không còn chạy, hoặc vừa bị xoá ở máy chủ
        if (refused(error, 400, 'GPS_TRIP_NOT_IN_TRANSIT') || coded(error, 'TRIP_NOT_FOUND')) throw notInTransit(tripId, error.status)
        throw error
      }
    },

    // Điện thoại gửi thẳng vị trí lên backend: không có công tắc nào ở máy chủ để bật / tắt
    async setDriverGps() {},

    // GET /api/driver/trips/{id}/exceptions
    async fetchTripExceptions(tripId) {
      try {
        const list = await client().get<readonly DriverTripExceptionDto[]>(`/api/driver/trips/${encodeURIComponent(tripId)}/exceptions`)
        return (list ?? []).map((item): DriverTripException => ({
          id: String(item.id),
          type: (item.type as DriverTripException['type']) ?? 'OTHER',
          description: item.description ?? '',
          delayMinutes: item.delayMinutes ?? 0,
          status: (item.status as DriverTripException['status']) ?? 'OPEN',
          stopNumber: item.stopNumber ?? undefined,
          reportedAt: item.reportedAt ?? '',
          reportedBy: item.reportedBy ?? undefined,
          escalationReason: item.escalation?.reason ?? undefined,
          resolutionNote: item.resolution?.note ?? undefined,
          resolvedAt: item.resolution?.at ?? undefined,
        }))
      } catch {
        return []
      }
    },

    // POST /api/driver/trips/{id}/exceptions
    async reportTripException(tripId, input) {
      const result = await client().post<{ id?: string }>(`/api/driver/trips/${encodeURIComponent(tripId)}/exceptions`, {
        body: input,
        query: { driverId: driverId() },
      })
      return { id: result.id ?? 'EXC-0' }
    },

    // GET /api/notifications
    async fetchNotifications() {
      return driverNotificationsOf(await fetchServerNotifications(client()), userId())
    },

    // POST /api/notifications/read
    async markNotificationsRead(ids) {
      return driverNotificationsOf(await markServerNotificationsRead(client(), ids), userId())
    },

    // GET /api/driver/open-trips
    async fetchOpenTrips(): Promise<OpenTrip[]> {
      const dtos = (await client().get<readonly OpenTripDto[] | null>('/api/driver/open-trips')) ?? []
      return dtos.map(openTripOf)
    },

    // POST /api/driver/trips/{id}/claim
    async claimTrip(tripId: string, note?: string): Promise<DriverTripClaim> {
      const body = note !== undefined && note.trim() !== '' ? { note: note.trim() } : {}
      const dto = await client().post<TripClaimDto>(`/api/driver/trips/${encodeURIComponent(tripId)}/claim`, { body })
      return tripClaimOf(dto)
    },

    // POST /api/driver/trips/{id}/claim/cancel
    async cancelClaim(tripId: string): Promise<DriverTripClaim> {
      const dto = await client().post<TripClaimDto>(`/api/driver/trips/${encodeURIComponent(tripId)}/claim/cancel`)
      return tripClaimOf(dto)
    },
  }
}
