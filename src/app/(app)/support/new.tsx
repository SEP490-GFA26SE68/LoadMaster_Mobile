import { OfflineGate } from '@/components/OfflineGate'
import { SupportNewScreen } from '@/features/support/SupportNewScreen'

/** Form gửi yêu cầu hỗ trợ. */
export default function SupportNewRoute() {
  return (
    <OfflineGate feature="support">
      <SupportNewScreen />
    </OfflineGate>
  )
}
