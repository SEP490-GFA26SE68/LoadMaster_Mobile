import { onlineManager } from '@tanstack/react-query'

import { deviceFiles, type DeviceFiles } from '@/data/device-files'
import { ApiError, currentUserId } from '@/data/http'
import { randomUuid } from '@/lib/uuid'

import type { CurrentStopDto } from '../driver-http-dto'
import type { DriverSupport, StopKey } from '../driver-model'
import { connectionLost } from './connection'
import { createOutbox, type Outbox } from './outbox'
import { applied, type StopCommand } from './outbox-model'
import { createReadCopies, type ReadCopies } from './read-copies'

/** Việc này thuộc điểm nào của chuyến nào. */
export type StopTarget = { readonly tripId: string; readonly stop: StopKey; readonly stopName: string }

export type ReplayHeaders = Readonly<Record<string, string>>

/** `queued`: việc nằm trên máy, gửi khi có mạng lại. */
export type Submitted<T> = { readonly kind: 'sent'; readonly value: T } | { readonly kind: 'queued' }

export type OfflineDesk = {
  /** Máy chủ nhận được việc gửi lại sau — theo lần hỏi gần nhất, kể cả của lần mở app trước. */
  readonly enabled: () => boolean
  readonly outbox: Outbox
  readonly copies: ReadCopies
  /** Hỏi máy chủ làm được gì và nhớ câu trả lời; không tới được thì trả câu đã nhớ. */
  readonly support: (read: () => Promise<DriverSupport>) => Promise<DriverSupport>
  readonly submit: <T>(target: StopTarget, command: StopCommand, send: (headers?: ReplayHeaders) => Promise<T>) => Promise<Submitted<T>>
  /** Máy chủ đã nhận việc này: bản sao của điểm theo kịp. */
  readonly settled: (target: Pick<StopTarget, 'tripId' | 'stop'>, command: StopCommand, occurredAt: string) => void
}

export type DeskDeps = {
  readonly files?: DeviceFiles
  readonly userId?: () => string | null
  readonly online?: () => boolean
  readonly now?: () => number
  readonly newId?: () => string
}

/** Tên bản sao của từng phần dữ liệu. */
export const copyNames = {
  support: 'support',
  trips: 'trips',
  stop: (tripId: string) => `stop-${tripId}`,
  times: (tripId: string) => `times-${tripId}`,
  plan: (tripId: string) => `plan-${tripId}`,
}

export const replayHeaders = ({ id, occurredAt }: { readonly id: string; readonly occurredAt: string }): ReplayHeaders => ({
  'Idempotency-Key': id,
  'X-Occurred-At': occurredAt,
})

export function createDesk({
  files = deviceFiles(),
  userId = currentUserId,
  online = () => onlineManager.isOnline(),
  now = Date.now,
  newId = randomUuid,
}: DeskDeps = {}): OfflineDesk {
  let learned: { readonly user: string; readonly support: DriverSupport } | undefined
  const known = (): DriverSupport | undefined => (learned !== undefined && learned.user === userId() ? learned.support : copies.peek<DriverSupport>(copyNames.support))
  const enabled = () => known()?.offlineReplay === true

  const outbox = createOutbox({ files, userId })
  const copies = createReadCopies({ files, userId, online, now, enabled })

  const waits = (tripId: string) => outbox.list().some((item) => item.tripId === tripId && item.error === undefined)

  function settled({ tripId, stop }: Pick<StopTarget, 'tripId' | 'stop'>, command: StopCommand, occurredAt: string) {
    const name = copyNames.stop(tripId)
    const copy = copies.peek<CurrentStopDto>(name)
    if (copy === undefined || String(copy.stopId) !== stop.ref) return
    if (command.kind === 'complete') copies.drop(name)
    else copies.patch<CurrentStopDto>(name, (dto) => applied(dto, command, occurredAt))
  }

  return {
    enabled,
    outbox,
    copies,
    settled,

    async support(read) {
      const user = userId()
      const saved = known()
      if (saved !== undefined && !copies.reachable()) return saved
      try {
        const support = await read()
        if (user !== null && userId() === user) {
          learned = { user, support }
          copies.put(copyNames.support, support)
        }
        return support
      } catch (error) {
        if (saved === undefined || !connectionLost(error)) throw error
        return saved
      }
    },

    async submit(target, command, send) {
      if (!enabled()) return { kind: 'sent', value: await send() }
      const entry = { ...target, id: newId(), occurredAt: new Date(now()).toISOString(), command }
      const hold = () => {
        if (!outbox.add(entry)) throw new ApiError('DEVICE_STORAGE_FULL')
        return { kind: 'queued' } as const
      }
      if (!copies.reachable() || waits(target.tripId)) return hold()
      try {
        const value = await send(replayHeaders(entry))
        settled(target, command, entry.occurredAt)
        return { kind: 'sent', value }
      } catch (error) {
        if (!connectionLost(error)) throw error
        copies.markDown()
        return hold()
      }
    },
  }
}

let shared: OfflineDesk | undefined

/** Bàn việc của máy này: adapter tài xế và adapter bằng chứng giao hàng dùng chung một hàng chờ. */
export function offlineDesk(): OfflineDesk {
  shared ??= createDesk()
  return shared
}
