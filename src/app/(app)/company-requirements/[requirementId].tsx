import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { RequirementDetailScreen } from '@/features/requirements/RequirementDetailScreen'

/** Chi tiết một yêu cầu giao. */
export default function RequirementDetailRoute() {
  const { requirementId } = useLocalSearchParams<{ requirementId: string }>()
  return (
    <OfflineGate feature="requirements">
      <RequirementDetailScreen key={requirementId} requirementId={requirementId} />
    </OfflineGate>
  )
}
