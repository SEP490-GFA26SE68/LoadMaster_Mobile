import { ApiError } from '@/data/http'

import type { DriverApi } from './driver-api'
import type { DriverSession } from './driver-http-session'
import { deliveryPackageOf, isUnloaded, packageOfCode, remainingAtStop, withUnloaded } from './driver-http-stop'
import type { CompleteStopResult, StopKey } from './driver-model'
import type { StopCommand } from './offline/outbox-model'
import { sendStop } from './offline/stop-send'
import { completeResultOf } from './stop-outcome'

type StopWrites = Pick<
  DriverApi,
  'arriveAtStop' | 'confirmUnload' | 'confirmUnloadStop' | 'confirmUnloadManually' | 'reportDeliveryIssue' | 'completeStop'
>

/**
 * Lệnh ghi ở điểm giao của nguồn backend (`driver-http.ts`): đến nơi, dỡ, sự cố theo kiện, hoàn tất điểm. Mỗi lệnh gửi ngay; không tới được
 * máy chủ thì nằm trong hàng chờ của máy (`offline/desk.ts`) và gửi lại bằng chính `sendStop`.
 */
export function stopWrites(session: DriverSession): StopWrites {
  const { desk, mine, stopOf } = session

  function submit(tripId: string, stop: StopKey, command: StopCommand) {
    const target = { tripId, stop, stopName: mine().stops.get(tripId)?.stopName ?? String(stop.number) }
    return desk().submit(target, command, (headers) => sendStop(session, target, command, headers))
  }

  return {
    async arriveAtStop(tripId, stop) {
      await submit(tripId, stop, { kind: 'arrive' })
    },

    async confirmUnload(tripId, { stop, method, code }) {
      const dto = await stopOf(tripId, stop)
      const pkg = packageOfCode(dto, code)
      if (pkg.kind === 'unknown') throw new ApiError('PACKAGE_CODE_UNKNOWN', { params: { code: code.trim() } })
      if (pkg.kind === 'ambiguous') throw new ApiError('UNLOAD_CODE_AMBIGUOUS', { params: { code: code.trim(), count: pkg.count } })
      const { packageId, label } = pkg
      if (isUnloaded(dto, packageId)) throw new ApiError('PACKAGE_ALREADY_UNLOADED', { params: { code: label } })
      await submit(tripId, stop, { kind: 'unload', packageId, label, method })
      // Lần gõ kế tiếp trước khi màn đọc lại điểm cũng thấy kiện này đã xong
      mine().stops.set(tripId, withUnloaded(dto, packageId))
      return { id: String(packageId) }
    },

    async confirmUnloadStop(tripId, { stop, method, code }) {
      const dto = await stopOf(tripId, stop)
      const pkg = packageOfCode(dto, code)
      if (pkg.kind === 'unknown') throw new ApiError('PACKAGE_CODE_UNKNOWN', { params: { code: code.trim() } })
      if (pkg.kind === 'ambiguous') throw new ApiError('UNLOAD_CODE_AMBIGUOUS', { params: { code: code.trim(), count: pkg.count } })
      if (isUnloaded(dto, pkg.packageId)) throw new ApiError('PACKAGE_ALREADY_UNLOADED', { params: { code: pkg.label } })
      const ids: string[] = []
      let current = dto
      for (const item of remainingAtStop(dto)) {
        const row = deliveryPackageOf(current, String(item.packageId))
        if (row === undefined) continue
        await submit(tripId, stop, { kind: 'unload', packageId: row.packageId, label: row.label, method })
        current = withUnloaded(current, row.packageId)
        mine().stops.set(tripId, current)
        ids.push(String(row.packageId))
      }
      return { ids }
    },

    async confirmUnloadManually(tripId, { stop, itemId, reason, note }) {
      const pkg = deliveryPackageOf(await stopOf(tripId, stop), itemId)
      // Kiện nhận ở điểm nhận: backend chưa có xác nhận tay
      if (pkg === undefined) throw new ApiError('NOT_SUPPORTED')
      const { packageId, label } = pkg
      await submit(tripId, stop, { kind: 'manual', packageId, label, reason, note: note ?? null })
      mine().stops.delete(tripId)
      return { id: String(packageId) }
    },

    async reportDeliveryIssue(tripId, { stop, itemId, kind, note }) {
      const pkg = deliveryPackageOf(await stopOf(tripId, stop), itemId)
      if (pkg === undefined) throw new ApiError('PACKAGE_NOT_AT_STOP', { params: { code: itemId } })
      const { packageId, label } = pkg
      await submit(tripId, stop, { kind: 'issue', packageId, label, issue: kind, note: note ?? null })
      mine().stops.delete(tripId)
    },

    async completeStop(tripId, stop): Promise<CompleteStopResult> {
      const done = await submit(tripId, stop, { kind: 'complete' })
      mine().stops.delete(tripId)
      return done.kind === 'queued' ? { tripCompleted: false, hasNext: false, queued: true } : completeResultOf(done.value)
    },
  }
}
