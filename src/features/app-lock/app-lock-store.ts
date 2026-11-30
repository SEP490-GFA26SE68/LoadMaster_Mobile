import { useEffect, useSyncExternalStore } from 'react'

import { readStored, writeStored } from '@/lib/storage'

/**
 * Người này có bật khoá ứng dụng trên máy này không. Lưu theo từng người trong kho khoá của máy: điện thoại dùng chung thì mỗi người một
 * lựa chọn, đăng xuất rồi đăng nhập lại vẫn nhớ. Kho khoá không đọc được thì coi như tắt — cất phiên đăng nhập cũng ở đó, không khoá
 * người dùng ở ngoài vì máy lỗi.
 */
const known = new Map<string, boolean>()
const listeners = new Set<() => void>()

const keyOf = (userId: string) => `appLock.${userId}`

function remember(userId: string, enabled: boolean) {
  known.set(userId, enabled)
  for (const listener of listeners) listener()
}

export async function loadAppLock(userId: string): Promise<boolean> {
  const cached = known.get(userId)
  if (cached !== undefined) return cached
  const stored = await readStored(keyOf(userId))
  const enabled = known.get(userId) ?? (stored.ok && stored.value !== null)
  remember(userId, enabled)
  return enabled
}

/** Trả `false` khi kho khoá không ghi được: lựa chọn giữ như cũ. */
export async function setAppLock(userId: string, enabled: boolean): Promise<boolean> {
  if (!(await writeStored(keyOf(userId), enabled ? '1' : null))) return false
  remember(userId, enabled)
  return true
}

/** `null`: chưa đọc xong, hoặc chưa có người dùng. */
export function useAppLock(userId: string | undefined): boolean | null {
  useEffect(() => {
    if (userId !== undefined) void loadAppLock(userId)
  }, [userId])
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    () => (userId === undefined ? null : (known.get(userId) ?? null)),
  )
}

/** Test: bỏ bản trong bộ nhớ như khi mở app lại, cùng lúc với `resetNativeMocks`. */
;(globalThis as { resetAppLockForTest?: () => void }).resetAppLockForTest = () => known.clear()
