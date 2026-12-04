import { onlineManager } from '@tanstack/react-query'

import { deviceFiles, type DeviceFiles } from '@/data/device-files'
import { currentUserId } from '@/data/http'

import { connectionLost } from './connection'

/** Giá trị vừa đọc; `savedAt` (mốc ms) có khi đây là bản sao trên máy. */
export type Copied<T> = { readonly value: T; readonly savedAt?: number }

export type ReadCopies = {
  /** Đọc máy chủ và cất lại; không tới được máy chủ mà có bản sao thì trả bản sao. */
  readonly through: <T>(name: string, read: () => Promise<T>) => Promise<Copied<T>>
  readonly peek: <T>(name: string) => T | undefined
  readonly put: (name: string, value: unknown) => void
  /** Sửa giá trị của một bản sao, giữ lúc đọc. */
  readonly patch: <T>(name: string, next: (value: T) => T) => void
  readonly drop: (name: string) => void
  /** Bỏ mọi bản sao có tên không thoả. */
  readonly keep: (wanted: (name: string) => boolean) => void
  readonly reachable: () => boolean
  readonly markDown: () => void
  readonly markUp: () => void
}

export type ReadCopiesDeps = {
  readonly files?: DeviceFiles
  readonly userId?: () => string | null
  readonly online?: () => boolean
  readonly now?: () => number
  /** Máy chủ nhận được việc gửi lại sau: chỉ khi đó màn mới chạy bằng bản sao. */
  readonly enabled: () => boolean
}

/** Sau một lần không tới được máy chủ, bấy lâu các lần đọc có bản sao dùng luôn bản sao thay vì cùng chờ quá giờ. */
const DOWN_MS = 10_000

const COPIES_FOLDER = 'copies'

type Stored = { readonly at: number; readonly value: unknown }

export function createReadCopies({
  files = deviceFiles(),
  userId = currentUserId,
  online = () => onlineManager.isOnline(),
  now = Date.now,
  enabled,
}: ReadCopiesDeps): ReadCopies {
  let downUntil = 0
  const reachable = () => online() && now() >= downUntil
  const folder = () => {
    const user = userId()
    return user === null ? null : `${COPIES_FOLDER}/${user}`
  }

  function stored(name: string): Stored | undefined {
    const at = folder()
    const found = at === null ? undefined : files.read(at, name)
    return typeof found === 'object' && found !== null && typeof (found as Partial<Stored>).at === 'number' ? (found as Stored) : undefined
  }

  function store(name: string, entry: Stored) {
    const at = folder()
    if (at !== null) files.write(at, name, entry)
  }

  async function through<T>(name: string, read: () => Promise<T>): Promise<Copied<T>> {
    const user = userId()
    const copy = (): Copied<T> | undefined => {
      const found = enabled() && userId() === user ? stored(name) : undefined
      return found === undefined ? undefined : { value: found.value as T, savedAt: found.at }
    }
    const saved = reachable() ? undefined : copy()
    if (saved !== undefined) return saved
    try {
      const value = await read()
      downUntil = 0
      if (enabled() && userId() === user) store(name, { at: now(), value })
      return { value }
    } catch (error) {
      if (!connectionLost(error)) throw error
      downUntil = now() + DOWN_MS
      const fallback = copy()
      if (fallback === undefined) throw error
      return fallback
    }
  }

  return {
    through,
    reachable,
    markDown() {
      downUntil = now() + DOWN_MS
    },
    markUp() {
      downUntil = 0
    },
    peek<T>(name: string) {
      return stored(name)?.value as T | undefined
    },
    put(name, value) {
      store(name, { at: now(), value })
    },
    patch<T>(name: string, next: (value: T) => T) {
      const found = stored(name)
      if (found !== undefined) store(name, { at: found.at, value: next(found.value as T) })
    },
    drop(name) {
      const at = folder()
      if (at !== null) files.remove(at, name)
    },
    keep(wanted) {
      const at = folder()
      if (at === null) return
      for (const name of files.list(at)) if (!wanted(name)) files.remove(at, name)
    },
  }
}

/** Đăng xuất: bỏ mọi bản sao dữ liệu trên máy. Việc chờ gửi ở lại. */
export function clearReadCopies(files: DeviceFiles = deviceFiles()): void {
  files.clear(COPIES_FOLDER)
}
