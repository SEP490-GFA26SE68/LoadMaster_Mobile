import type { ReactNode } from 'react'

import { OfflineGate } from '@/components/OfflineGate'

import { OutboxNotice } from './OutboxNotice'
import { useOfflineQueue } from './useOutbox'

/**
 * `OfflineGate` của màn chuyến và màn điểm giao của tài xế: việc ở điểm giao ghi được khi mất mạng (nếu máy chủ nhận việc gửi lại sau), và
 * dải hàng chờ nằm dưới dải trời.
 */
export function DriverOfflineGate({ children }: { children: ReactNode }) {
  return (
    <OfflineGate feature="driver" queue={useOfflineQueue()} notice={<OutboxNotice />}>
      {children}
    </OfflineGate>
  )
}
