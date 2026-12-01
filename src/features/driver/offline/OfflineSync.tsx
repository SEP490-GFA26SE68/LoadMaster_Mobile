import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { useOnline } from '@/data/network'
import { proofKeys } from '@/features/proof/useProofQueries'

import { driverKeys } from '../useDriverQueries'
import type { FlushResult } from './flush'
import { offlineSource, useOfflineQueue, useOutbox } from './useOutbox'

/** Máy có mạng mà máy chủ chưa nhận: thử lại sau 30 giây, giãn gấp đôi tới 2 phút. */
const RETRY_MS = 30_000
const MAX_RETRY_MS = 120_000

const STUCK: FlushResult = { changedTrips: [], waiting: true }

/**
 * Gửi hàng chờ của tài xế, không vẽ gì. Gửi khi có mạng lại, khi có việc mới phải xếp sau việc đang chờ, và khi tài xế gửi lại hay bỏ một
 * việc bị từ chối. Gửi được việc của chuyến nào thì màn của chuyến đó đọc lại máy chủ.
 */
export function OfflineSync() {
  const queue = useOfflineQueue()
  const online = useOnline()
  const items = useOutbox()
  const client = useQueryClient()
  const newest = items.filter(({ error }) => error === undefined).at(-1)?.id
  const refused = items
    .filter(({ error }) => error !== undefined)
    .map(({ id }) => id)
    .join(' ')

  useEffect(() => {
    if (!queue || !online || newest === undefined) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let delay = RETRY_MS

    async function run() {
      const { changedTrips, waiting } = (await offlineSource()?.flush().catch(() => STUCK)) ?? STUCK
      // Lượt gửi này đã đổi dữ liệu ở máy chủ, kể cả khi hàng chờ đổi giữa chừng
      if (changedTrips.length > 0) {
        void client.invalidateQueries({ queryKey: driverKeys.all })
        for (const tripId of changedTrips) void client.invalidateQueries({ queryKey: proofKeys.driver(tripId) })
      }
      if (stopped || !waiting) return
      timer = setTimeout(() => void run(), delay)
      delay = Math.min(delay * 2, MAX_RETRY_MS)
    }

    void run()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [client, newest, online, queue, refused])

  return null
}
