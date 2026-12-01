import { deviceFiles, type DeviceFiles } from '@/data/device-files'
import { currentUserId } from '@/data/http'

import type { OutboxError, OutboxItem } from './outbox-model'

/** Một việc vừa làm, chưa xếp vào hàng. */
export type OutboxEntry = Omit<OutboxItem, 'seq' | 'error'>

export type Outbox = {
  /** Việc chờ gửi của người đang đăng nhập, theo thứ tự đã làm. Cùng một mảng tới khi có gì đổi. */
  readonly list: () => readonly OutboxItem[]
  /** `false`: máy không ghi được, việc **chưa** được giữ. */
  readonly add: (entry: OutboxEntry) => boolean
  readonly drop: (id: string) => void
  readonly fail: (id: string, error: OutboxError) => void
  /** Bỏ lỗi của một việc để gửi lại. */
  readonly retry: (id: string) => void
  readonly subscribe: (listener: () => void) => () => void
}

export type OutboxDeps = {
  readonly files?: DeviceFiles
  readonly userId?: () => string | null
}

const NOTHING: readonly OutboxItem[] = []

const folderOf = (userId: string) => `outbox/${userId}`
/** Tên tệp mang số thứ tự nên danh sách tệp đã đúng thứ tự làm việc. */
const fileOf = ({ seq, id }: OutboxItem) => `${String(seq).padStart(8, '0')}-${id}`

/** Hàng việc chờ gửi, mỗi việc một tệp trên máy: đóng app, hết pin, đăng xuất đều còn. */
export function createOutbox({ files = deviceFiles(), userId = currentUserId }: OutboxDeps = {}): Outbox {
  const listeners = new Set<() => void>()
  let loaded: { readonly user: string; items: readonly OutboxItem[] } | undefined

  function mine() {
    const user = userId()
    if (user === null) return null
    if (loaded?.user !== user) {
      const folder = folderOf(user)
      loaded = { user, items: files.list(folder).flatMap((name) => itemOf(files.read(folder, name))) }
    }
    return loaded
  }

  function replace(box: { items: readonly OutboxItem[] }, items: readonly OutboxItem[]) {
    box.items = items
    for (const listener of listeners) listener()
  }

  function change(id: string, next: (item: OutboxItem) => OutboxItem) {
    const box = mine()
    const before = box?.items.find((item) => item.id === id)
    if (box === null || before === undefined) return
    const after = next(before)
    files.write(folderOf(box.user), fileOf(after), after)
    replace(box, box.items.map((item) => (item.id === id ? after : item)))
  }

  return {
    list: () => mine()?.items ?? NOTHING,
    add(entry) {
      const box = mine()
      if (box === null) return false
      const item: OutboxItem = { ...entry, seq: (box.items.at(-1)?.seq ?? 0) + 1 }
      if (!files.write(folderOf(box.user), fileOf(item), item)) return false
      replace(box, [...box.items, item])
      return true
    },
    drop(id) {
      const box = mine()
      const found = box?.items.find((item) => item.id === id)
      if (box === null || found === undefined) return
      files.remove(folderOf(box.user), fileOf(found))
      replace(box, box.items.filter((item) => item.id !== id))
    },
    fail: (id, error) => change(id, (item) => ({ ...item, error })),
    retry: (id) => change(id, ({ error: _, ...item }) => item),
    subscribe(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

function itemOf(stored: unknown): OutboxItem[] {
  if (typeof stored !== 'object' || stored === null) return []
  const { id, seq, tripId, occurredAt, stop, command } = stored as Partial<OutboxItem>
  const whole =
    typeof id === 'string' && typeof seq === 'number' && typeof tripId === 'string' && typeof occurredAt === 'string' && stop?.ref !== undefined && command?.kind !== undefined
  return whole ? [stored as OutboxItem] : []
}
