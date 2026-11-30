import { useRouter } from 'expo-router'
import { ClipboardList } from 'lucide-react-native'

import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'

import { TRIP_CLAIMS } from '../trip-routes'
import { usePendingTripClaims, useTripClaimsAvailable } from './useTripClaimsQueries'

/** Nút phụ mở màn Phiếu xin chuyến, kèm số phiếu đang chờ khi đã đọc được. Nguồn không có phiếu xin chuyến thì không vẽ gì. */
export function TripClaimsEntry() {
  const t = useT()
  const router = useRouter()
  const available = useTripClaimsAvailable()
  const pending = usePendingTripClaims(available).data?.length ?? 0
  if (!available) return null
  return (
    <Button variant="secondary" icon={ClipboardList} onPress={() => router.push(TRIP_CLAIMS)}>
      {pending === 0 ? t('tripClaims.entry') : t('tripClaims.entryPending', { count: pending })}
    </Button>
  )
}
