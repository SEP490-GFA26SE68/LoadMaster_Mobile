import { OfflineGate } from '@/components/OfflineGate'
import { SupportListScreen } from '@/features/support/SupportListScreen'

/** Yêu cầu hỗ trợ do mình gửi, mở từ Tài khoản, chuông và trợ lý Lumo. */
export default function SupportListRoute() {
  return (
    <OfflineGate feature="support">
      <SupportListScreen />
    </OfflineGate>
  )
}
