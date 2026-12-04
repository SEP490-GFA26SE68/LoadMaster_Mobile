import { useSyncExternalStore } from 'react'

import { driverOffline } from '../driver-api'
import { useDriverSupport } from '../useDriverSupport'
import type { DriverOffline } from './driver-offline'
import type { OutboxItem } from './outbox-model'

const NONE: readonly OutboxItem[] = []
const idle = () => undefined

/** Hàng chờ của nguồn tài xế đang dùng; `null` khi nguồn không có (kho mẫu, nguồn chưa nối). */
export function offlineSource(): DriverOffline | null {
  try {
    return driverOffline()
  } catch {
    return null
  }
}

const subscribe = (listener: () => void) => offlineSource()?.subscribe(listener) ?? idle
const items = () => offlineSource()?.list() ?? NONE
const enabled = () => offlineSource()?.enabled() ?? false

/** Việc chờ gửi của tài xế đang đăng nhập, kể cả việc máy chủ đã từ chối. */
export function useOutbox(): readonly OutboxItem[] {
  return useSyncExternalStore(subscribe, items, items)
}

/**
 * Máy chủ nhận được việc gửi lại sau. Đọc cả điều máy còn nhớ, ngay lần vẽ đầu: mở app lúc đang mất mạng mà chưa biết thì truy vấn bị tạm
 * dừng và không chạy tiếp.
 */
export function useOfflineQueue(): boolean {
  const remembered = useSyncExternalStore(subscribe, enabled, enabled)
  const { offlineReplay } = useDriverSupport()
  return offlineReplay || remembered
}

/** Ảnh / chữ ký của điểm này đã lưu trên máy, chưa lên máy chủ. */
export function useProofQueued(stopRef: string): boolean {
  return useOutbox().some(({ command, stop, error }) => command.kind === 'proof' && stop.ref === stopRef && error === undefined)
}
