import { getMockDb } from '@/data/mock-db'
import { ApiError } from '@/data/http'

import type { DriverApi } from './driver-api'
import { fetchTripDetail } from './driver-mock-detail'
import { fetchNotifications } from './driver-mock-notifications'
import { fetchMyTrips, fetchTripScreen } from './driver-mock-trips'

/*
 * Nguồn kho mẫu của màn tài xế, như bản web: kho biết người đang đăng nhập; tài xế chỉ đọc được chuyến gán cho mình — chuyến của người
 * khác là `NOT_FOUND` như chuyến không tồn tại. Kiện chỉ được ghi "đã dỡ" qua đối chiếu: không có hàm đánh dấu tay.
 */

/** Kho mẫu làm được mọi việc của tài xế; vị trí GPS chỉ ở lại kho trong máy. */
export function mockDriverApi(): DriverApi {
  const db = () => getMockDb()
  return {
    offline: null,
    capabilities: {
      depart: true,
      departFromList: false,
      arrive: true,
      manualConfirm: true,
      deliveryIssues: true,
      tripExceptions: true,
      gps: true,
      notifications: true,
      payroll: false,
      gpsLocalOnly: true,
      tripClaims: false,
    },
    async fetchSupport() {
      return { deliveryProof: true, offlineReplay: false }
    },
    fetchMyTrips,
    async fetchPayroll() {
      throw new ApiError('NOT_SUPPORTED')
    },
    fetchTripDetail,
    fetchTripScreen,
    async startDelivery(tripId) {
      await db().startDelivery(tripId)
    },
    async arriveAtStop(tripId, stop) {
      await db().arriveAtStop(tripId, stop.number)
    },
    async confirmUnload(tripId, { stop, method, code }) {
      const { packageInstanceId } = await db().confirmUnloadByQr(tripId, stop.number, code, method)
      return { id: packageInstanceId }
    },
    async confirmUnloadStop(tripId, { stop, method, code }) {
      const database = db()
      const { packageInstanceId } = await database.confirmUnloadByQr(tripId, stop.number, code, method)
      const [trip, labels] = await Promise.all([database.getTrip(tripId), database.listTripLabels(tripId)])
      const scanned = labels.find((label) => label.packageInstanceId === packageInstanceId)
      const unloaded = new Set(trip.delivery?.stops.find((item) => item.number === stop.number)?.unloadedIds ?? [])
      const rest = labels.filter(
        (label) => label.deliveryStop === (scanned?.deliveryStop ?? stop.number) && !unloaded.has(label.packageInstanceId),
      )
      const ids = [packageInstanceId]
      for (const label of rest) {
        const next = await database.confirmUnloadByQr(tripId, stop.number, label.qrToken, method)
        ids.push(next.packageInstanceId)
      }
      return { ids }
    },
    async confirmUnloadManually(tripId, { stop, itemId, reason, note }) {
      const input = { packageInstanceId: itemId, reason, ...(note === undefined ? {} : { note }) }
      const { packageInstanceId } = await db().confirmUnloadManually(tripId, stop.number, input)
      return { id: packageInstanceId }
    },
    async reportDeliveryIssue(tripId, { stop, itemId, kind, note }) {
      await db().reportDeliveryIssue(tripId, { stopNumber: stop.number, packageInstanceId: itemId, kind, note: note ?? '' })
    },
    async completeStop(tripId, stop) {
      const trip = await db().completeStop(tripId, stop.number)
      const pending = trip.delivery?.stops.some((item) => item.completedAt === undefined) ?? false
      return { tripCompleted: trip.phase === 'completed', hasNext: trip.phase !== 'completed' && pending }
    },
    async fetchTripExceptions(tripId) {
      const list = await db().listTripExceptions(tripId)
      return list.map((item) => ({
        id: item.id,
        type: item.type,
        description: item.description,
        delayMinutes: item.delayMinutes,
        status: item.status,
        stopNumber: item.stopNumber,
        reportedAt: item.reportedAt,
        reportedBy: item.reportedBy ?? undefined,
        escalationReason: item.escalation?.reason,
        resolutionNote: item.resolution?.note,
        resolvedAt: item.resolution?.at,
      }))
    },
    async reportTripException(tripId, input) {
      const { id } = await db().reportTripException(tripId, input)
      return { id }
    },
    async setDriverGps(tripId, enabled) {
      await db().setDriverGps(tripId, enabled)
    },
    async postLocation(tripId, location) {
      const { recordedAt } = await db().postDriverLocation(tripId, location)
      return { recordedAt }
    },
    fetchNotifications,
    // "Đã đọc" của kho mẫu là trạng thái giao diện trong bộ nhớ (`notification-read.ts`), không phải dữ liệu của nguồn
    async markNotificationsRead() {
      throw new ApiError('NOT_SUPPORTED')
    },
    async fetchOpenTrips() {
      throw new ApiError('NOT_SUPPORTED')
    },
    async claimTrip() {
      throw new ApiError('NOT_SUPPORTED')
    },
    async cancelClaim() {
      throw new ApiError('NOT_SUPPORTED')
    },
  }
}
