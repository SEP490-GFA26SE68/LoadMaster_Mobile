import { ApiError } from '@/data/http'

import type { DriverApi } from './driver-api'
import type { CompleteStopDto } from './driver-http-dto'
import type { DriverSession } from './driver-http-session'
import { deliveryPackageOf, isUnloaded, packageOfCode, withUnloaded } from './driver-http-stop'
import { coded, refused } from './driver-http-support'
import type { CompleteStopResult } from './driver-model'
import { completeResultOf } from './stop-outcome'

type StopWrites = Pick<DriverApi, 'arriveAtStop' | 'confirmUnload' | 'confirmUnloadManually' | 'reportDeliveryIssue' | 'completeStop'>

/** Lệnh ghi ở điểm giao của nguồn backend (`driver-http.ts`): đến nơi, dỡ, sự cố theo kiện, hoàn tất điểm. */
export function stopWrites({ client, mine, driverId, notInTransit, stopOf }: DriverSession): StopWrites {
  return {
    // POST /api/driver/stops/{id}/arrive
    async arriveAtStop(tripId, stop) {
      try {
        await client().post(`/api/driver/stops/${encodeURIComponent(stop.ref)}/arrive`)
      } catch (error) {
        // Đã báo đến từ trước (máy khác, hoặc lượt bấm trước mất phản hồi): lần đọc lại mang giờ đến của máy chủ
        if (coded(error, 'DELIVERY_STOP_ALREADY_ARRIVED')) return
        if (refused(error, 400, 'GPS_TRIP_NOT_IN_TRANSIT') || coded(error, 'TRIP_NOT_FOUND')) throw notInTransit(tripId, error.status)
        throw error
      }
    },

    // POST /api/driver/packages/{id}/unload
    async confirmUnload(tripId, { stop, method, code }) {
      const dto = await stopOf(tripId, stop)
      const pkg = packageOfCode(dto, code)
      if (pkg.kind === 'unknown') throw new ApiError('PACKAGE_CODE_UNKNOWN', { params: { code: code.trim() } })
      if (pkg.kind === 'ambiguous') throw new ApiError('UNLOAD_CODE_AMBIGUOUS', { params: { code: code.trim(), count: pkg.count } })
      const { packageId, label } = pkg
      if (isUnloaded(dto, packageId)) throw new ApiError('PACKAGE_ALREADY_UNLOADED', { params: { code: label } })
      try {
        await client().post(`/api/driver/packages/${packageId}/unload`, { query: { driverId: driverId() }, body: { method } })
      } catch (error) {
        // Đã dỡ ở máy khác sau lần đọc gần nhất: lần đọc lại (sau mỗi lệnh ghi) cho thấy kiện đã dỡ
        if (refused(error, 409, 'DUPLICATE_UNLOAD')) throw new ApiError('PACKAGE_ALREADY_UNLOADED', { status: 409, params: { code: label } })
        if (refused(error, 400, 'WRONG_DELIVERY_STOP')) throw new ApiError('PACKAGE_NOT_AT_STOP', { status: 400, params: { code: label } })
        throw error
      }
      // Lần gõ kế tiếp trước khi màn đọc lại điểm cũng thấy kiện này đã xong
      mine().stops.set(tripId, withUnloaded(dto, packageId))
      return { id: String(packageId) }
    },

    // POST /api/driver/packages/{id}/manual-unload
    async confirmUnloadManually(tripId, { stop, itemId, reason, note }) {
      const pkg = deliveryPackageOf(await stopOf(tripId, stop), itemId)
      // Kiện nhận ở điểm nhận: backend chưa có xác nhận tay
      if (pkg === undefined) throw new ApiError('NOT_SUPPORTED')
      try {
        await client().post(`/api/driver/packages/${pkg.packageId}/manual-unload`, { body: { reason, note: note ?? null } })
      } catch (error) {
        if (coded(error, 'DUPLICATE_UNLOAD')) throw new ApiError('PACKAGE_ALREADY_UNLOADED', { status: error.status, params: { code: pkg.label } })
        if (coded(error, 'WRONG_DELIVERY_STOP')) throw new ApiError('PACKAGE_NOT_AT_STOP', { status: error.status, params: { code: pkg.label } })
        throw error
      }
      mine().stops.delete(tripId)
      return { id: String(pkg.packageId) }
    },

    // POST /api/driver/packages/{id}/issues
    async reportDeliveryIssue(tripId, { stop, itemId, kind, note }) {
      const pkg = deliveryPackageOf(await stopOf(tripId, stop), itemId)
      if (pkg === undefined) throw new ApiError('PACKAGE_NOT_AT_STOP', { params: { code: itemId } })
      try {
        await client().post(`/api/driver/packages/${pkg.packageId}/issues`, { body: { kind: kind.toUpperCase(), note: note ?? null } })
      } catch (error) {
        if (coded(error, 'WRONG_DELIVERY_STOP')) throw new ApiError('PACKAGE_NOT_AT_STOP', { status: error.status, params: { code: pkg.label } })
        throw error
      }
      mine().stops.delete(tripId)
    },

    // POST /api/driver/stops/{id}/complete
    async completeStop(tripId, stop): Promise<CompleteStopResult> {
      let dto: CompleteStopDto | undefined
      try {
        dto = await client().post<CompleteStopDto>(`/api/driver/stops/${encodeURIComponent(stop.ref)}/complete`, { query: { driverId: driverId() } })
      } catch (error) {
        if (coded(error, 'MANUAL_CONFIRM_PENDING')) throw new ApiError('STOP_MANUAL_CONFIRM_PENDING', { status: error.status })
        if (refused(error, 400, 'INCOMPLETE_STOP_UNLOAD')) {
          const name = mine().stops.get(tripId)?.stopName ?? String(stop.number)
          throw new ApiError('STOP_NOT_COMPLETABLE', { status: 400, params: { name } })
        }
        throw error
      }
      mine().stops.delete(tripId)
      return completeResultOf(dto)
    },
  }
}
