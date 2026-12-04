import { useQuery } from '@tanstack/react-query'

import { fetchSupport } from './driver-api'
import type { DriverSupport } from './driver-model'

const NO_SUPPORT: DriverSupport = { deliveryProof: false, offlineReplay: false }

/**
 * Việc máy chủ đã bật (khác `useDriverCapabilities`: việc app nối được). Ngoài khoá `['driver']` vì các lần ghi không đổi nó, và vì vậy chạy
 * cả khi mất mạng — nguồn trả lần đọc gần nhất trên máy. Chưa đọc được thì coi như chưa bật.
 */
export function useDriverSupport(): DriverSupport {
  const { data } = useQuery({ queryKey: ['driver-support'], queryFn: fetchSupport, staleTime: 10 * 60_000 })
  return data ?? NO_SUPPORT
}
