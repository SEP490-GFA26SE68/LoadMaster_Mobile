import { currentUserId, isApiError } from '@/data/http'

import { connectionLost, replayOutcome } from './connection'
import type { OfflineDesk } from './desk'
import type { OutboxError, OutboxItem } from './outbox-model'

/** `waiting`: còn việc gửi được mà chưa gửi (mất mạng, máy chủ chưa sẵn sàng) — nơi gọi hẹn lượt sau. */
export type FlushResult = { readonly changedTrips: readonly string[]; readonly waiting: boolean }

export type FlushDeps = {
  readonly desk: OfflineDesk
  readonly send: (item: OutboxItem) => Promise<unknown>
  readonly userId?: () => string | null
}

/** Việc kế tiếp gửi được: việc đã bị từ chối giữ lại mọi việc sau nó của cùng chuyến. */
function nextOf(items: readonly OutboxItem[]): OutboxItem | undefined {
  const held = new Set<string>()
  for (const item of items) {
    if (held.has(item.tripId)) continue
    if (item.error === undefined) return item
    held.add(item.tripId)
  }
  return undefined
}

function errorOf(error: unknown): OutboxError {
  if (!isApiError(error)) return { code: 'SERVER_ERROR' }
  const params: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(error.params)) {
    if (typeof value === 'string' || typeof value === 'number') params[name] = value
  }
  return { code: error.code, params }
}

type Attempt = { readonly kind: 'done' } | { readonly kind: 'later'; readonly lost: boolean } | { readonly kind: 'failed'; readonly error: OutboxError }

async function attempted(item: OutboxItem, send: FlushDeps['send']): Promise<Attempt> {
  try {
    await send(item)
    return { kind: 'done' }
  } catch (error) {
    switch (replayOutcome(item.command, error)) {
      case 'done':
        return { kind: 'done' }
      case 'later':
        return { kind: 'later', lost: connectionLost(error) }
      case 'failed':
        return { kind: 'failed', error: errorOf(error) }
    }
  }
}

/** Gửi hàng chờ, mỗi lúc một lượt; gọi lại trong lúc đang gửi thì nhận kết quả của lượt đang chạy. */
export function createFlush({ desk, send, userId = currentUserId }: FlushDeps): () => Promise<FlushResult> {
  const { outbox, copies } = desk

  async function run(): Promise<FlushResult> {
    const user = userId()
    const changed = new Set<string>()
    let item = nextOf(outbox.list())
    if (item !== undefined) copies.markUp()
    while (item !== undefined) {
      const outcome = await attempted(item, send)
      // Người khác đã đăng nhập: hàng chờ bây giờ là của họ, kết quả này không phải
      if (userId() !== user) return { changedTrips: [...changed], waiting: false }
      if (outcome.kind === 'later') {
        if (outcome.lost) copies.markDown()
        return { changedTrips: [...changed], waiting: true }
      }
      changed.add(item.tripId)
      if (outcome.kind === 'failed') {
        outbox.fail(item.id, outcome.error)
      } else {
        desk.settled(item, item.command, item.occurredAt)
        outbox.drop(item.id)
      }
      item = nextOf(outbox.list())
    }
    return { changedTrips: [...changed], waiting: false }
  }

  let running: Promise<FlushResult> | undefined
  return () => {
    running ??= run().finally(() => {
      running = undefined
    })
    return running
  }
}
