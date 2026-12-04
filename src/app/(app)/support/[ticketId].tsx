import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { SupportThreadScreen } from '@/features/support/SupportThreadScreen'

/** Trao đổi của một yêu cầu hỗ trợ; `sent` là vừa gửi xong ở form. */
export default function SupportThreadRoute() {
  const { ticketId, sent } = useLocalSearchParams<{ ticketId: string; sent?: string }>()
  return (
    <OfflineGate feature="support">
      <SupportThreadScreen key={ticketId} ticketId={ticketId} justSent={sent === '1'} />
    </OfflineGate>
  )
}
