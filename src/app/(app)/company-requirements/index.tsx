import { OfflineGate } from '@/components/OfflineGate'
import { RequirementListScreen } from '@/features/requirements/RequirementListScreen'

/** Yêu cầu giao của công ty, mở từ lưới lối tắt của tab Tổng quan. */
export default function RequirementListRoute() {
  return (
    <OfflineGate feature="requirements">
      <RequirementListScreen />
    </OfflineGate>
  )
}
