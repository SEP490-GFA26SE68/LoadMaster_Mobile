import { useLocalSearchParams } from 'expo-router'

import { OfflineGate } from '@/components/OfflineGate'
import { PackageTypeEditScreen } from '@/features/packages/types/PackageTypeEditScreen'

export default function PackageTypeEditRoute() {
  const { typeId } = useLocalSearchParams<{ typeId: string }>()
  return (
    <OfflineGate feature="packages">
      <PackageTypeEditScreen key={typeId} typeId={typeId} />
    </OfflineGate>
  )
}
