import type { DriverSession } from '../driver-http-session'
import { replayHeaders, type OfflineDesk } from './desk'
import { createFlush, type FlushResult } from './flush'
import type { OutboxItem } from './outbox-model'
import { sendStop } from './stop-send'

/** Hàng chờ của tài xế: việc làm ở điểm giao lúc mất mạng. */
export type DriverOffline = {
  /** Máy chủ nhận được việc gửi lại sau; `false` thì mất mạng là không ghi được gì. */
  enabled(): boolean
  /** Cùng một mảng cho tới khi hàng chờ đổi. */
  list(): readonly OutboxItem[]
  subscribe(listener: () => void): () => void
  drop(id: string): void
  retry(id: string): void
  flush(): Promise<FlushResult>
}

export function driverOffline(session: DriverSession, desk: OfflineDesk): DriverOffline {
  const { outbox } = desk
  return {
    enabled: desk.enabled,
    list: outbox.list,
    subscribe: outbox.subscribe,
    drop: outbox.drop,
    retry: outbox.retry,
    flush: createFlush({ desk, userId: session.userId, send: (item) => sendStop(session, item, item.command, replayHeaders(item)) }),
  }
}
