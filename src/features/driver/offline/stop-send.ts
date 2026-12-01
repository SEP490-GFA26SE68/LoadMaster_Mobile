import { ApiError } from '@/data/http'
import { sendProof } from '@/features/proof/proof-send'

import type { CompleteStopDto } from '../driver-http-dto'
import type { DriverSession } from '../driver-http-session'
import { coded, refused } from '../driver-http-support'
import type { ReplayHeaders, StopTarget } from './desk'
import type { StopCommand } from './outbox-model'

type Sender = Pick<DriverSession, 'client' | 'driverId' | 'notInTransit'>

/** Gửi một việc ở điểm giao lên máy chủ — lúc vừa bấm hoặc từ hàng chờ — và đổi lỗi của máy chủ sang mã của app. */
export async function sendStop(
  sender: Sender,
  target: StopTarget,
  command: StopCommand,
  headers?: ReplayHeaders,
): Promise<CompleteStopDto | undefined> {
  try {
    return await post(sender, target, command, headers)
  } catch (error) {
    const told = translated(error, sender, target, command)
    if (told === DONE) return undefined
    throw told
  }
}

async function post({ client, driverId }: Sender, { stop }: StopTarget, command: StopCommand, headers?: ReplayHeaders) {
  const extra = headers && { headers }
  const stopPath = `/api/driver/stops/${encodeURIComponent(stop.ref)}`
  const packagePath = 'packageId' in command ? `/api/driver/packages/${command.packageId}` : ''
  switch (command.kind) {
    // POST /api/driver/stops/{id}/arrive
    case 'arrive':
      await client().post(`${stopPath}/arrive`, extra)
      return undefined
    // POST /api/driver/packages/{id}/unload
    case 'unload':
      await client().post(`${packagePath}/unload`, { query: { driverId: driverId() }, body: { method: command.method }, ...extra })
      return undefined
    // POST /api/driver/packages/{id}/manual-unload
    case 'manual':
      await client().post(`${packagePath}/manual-unload`, { body: { reason: command.reason, note: command.note }, ...extra })
      return undefined
    // POST /api/driver/packages/{id}/issues
    case 'issue':
      await client().post(`${packagePath}/issues`, { body: { kind: command.issue.toUpperCase(), note: command.note }, ...extra })
      return undefined
    case 'proof':
      await sendProof(client(), stop.ref, command.draft, headers)
      return undefined
    // POST /api/driver/stops/{id}/complete
    case 'complete':
      return client().post<CompleteStopDto>(`${stopPath}/complete`, { query: { driverId: driverId() }, ...extra })
  }
}

const DONE = Symbol('đã ghi từ trước')

function translated(error: unknown, { notInTransit }: Sender, { tripId, stopName }: StopTarget, command: StopCommand): unknown {
  switch (command.kind) {
    case 'arrive':
      // Đã báo đến từ trước (máy khác, hoặc lượt bấm trước mất phản hồi): lần đọc lại mang giờ đến của máy chủ
      if (coded(error, 'DELIVERY_STOP_ALREADY_ARRIVED')) return DONE
      if (refused(error, 400, 'GPS_TRIP_NOT_IN_TRANSIT') || coded(error, 'TRIP_NOT_FOUND')) return notInTransit(tripId, error.status)
      return error
    case 'unload':
      // Đã dỡ ở máy khác sau lần đọc gần nhất: lần đọc lại (sau mỗi lệnh ghi) cho thấy kiện đã dỡ
      if (refused(error, 409, 'DUPLICATE_UNLOAD')) return packageError('PACKAGE_ALREADY_UNLOADED', error, command.label)
      if (refused(error, 400, 'WRONG_DELIVERY_STOP')) return packageError('PACKAGE_NOT_AT_STOP', error, command.label)
      return error
    case 'manual':
      if (coded(error, 'DUPLICATE_UNLOAD')) return packageError('PACKAGE_ALREADY_UNLOADED', error, command.label)
      if (coded(error, 'WRONG_DELIVERY_STOP')) return packageError('PACKAGE_NOT_AT_STOP', error, command.label)
      return error
    case 'issue':
      return coded(error, 'WRONG_DELIVERY_STOP') ? packageError('PACKAGE_NOT_AT_STOP', error, command.label) : error
    case 'complete':
      if (coded(error, 'MANUAL_CONFIRM_PENDING')) return new ApiError('STOP_MANUAL_CONFIRM_PENDING', { status: error.status })
      if (!refused(error, 400, 'INCOMPLETE_STOP_UNLOAD')) return error
      return new ApiError('STOP_NOT_COMPLETABLE', { status: error.status, params: { name: stopName } })
    case 'proof':
      return error
  }
}

const packageError = (code: string, { status }: ApiError, label: string) => new ApiError(code, { status, params: { code: label } })
