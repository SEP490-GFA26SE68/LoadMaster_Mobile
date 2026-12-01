import { useEffect, useSyncExternalStore } from 'react'

import { readStored, writeStored } from './storage'

/** Xoá bản trong bộ nhớ của mọi lựa chọn (`resetNativeMocks` của test gọi, như khi mở app lại). */
const resets = new Set<() => void>()
;(globalThis as { resetPreferencesForTest?: () => void }).resetPreferencesForTest = () => resets.forEach((reset) => reset())

export type StoredPreference<T extends string> = {
  /** Đọc từ kho của máy lần đầu, các lần sau lấy bản trong bộ nhớ. */
  readonly load: () => Promise<T>
  readonly set: (value: T) => Promise<void>
  /** Giá trị đang biết; `null` khi chưa đọc xong. */
  readonly current: () => T | null
  readonly subscribe: (listener: () => void) => () => void
}

/**
 * Một lựa chọn của máy (không theo người dùng), giữ trong `lib/storage`. Kho từ chối hay giá trị lạ thì dùng `fallback`; ghi không được
 * thì lựa chọn giữ tới khi đóng app — như lựa chọn ngôn ngữ, không đáng một lời báo.
 */
export function createStoredPreference<T extends string>(key: string, values: readonly T[], fallback: T): StoredPreference<T> {
  let known: T | null = null
  const listeners = new Set<() => void>()
  resets.add(() => {
    known = null
  })

  function remember(value: T) {
    known = value
    for (const listener of listeners) listener()
  }

  return {
    async load() {
      if (known !== null) return known
      const stored = await readStored(key)
      // Người dùng vừa chọn trong lúc đang đọc: giữ lựa chọn mới
      const value = known ?? values.find((item) => stored.ok && item === stored.value) ?? fallback
      remember(value)
      return value
    },
    async set(value) {
      remember(value)
      await writeStored(key, value)
    },
    current: () => known,
    subscribe(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

/** Giá trị hiện tại của một lựa chọn; `null` khi chưa đọc xong. */
export function useStoredPreference<T extends string>(preference: StoredPreference<T>): T | null {
  useEffect(() => {
    void preference.load()
  }, [preference])
  return useSyncExternalStore(preference.subscribe, preference.current)
}
