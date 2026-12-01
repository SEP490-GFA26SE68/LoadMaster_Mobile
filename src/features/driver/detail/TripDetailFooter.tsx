import { useRouter } from 'expo-router'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'

import { DepartButton } from '../DepartButton'
import type { DriverTripDetail } from '../driver-model'
import { tripPath } from '../trip-paths'

export function TripDetailFooter({ detail }: { readonly detail: DriverTripDetail }) {
  const t = useT()
  const router = useRouter()

  if (detail.status === 'PLANNED') {
    return <Banner tone="info">{t('driver.detail.plannedNotice')}</Banner>
  }

  if (detail.status === 'LOADING') {
    return detail.loadingCompleted ? (
      <DepartButton
        tripId={detail.id}
        tripCode={detail.code}
        primary
        blockedReason={undefined}
        href={tripPath(detail.id)}
      />
    ) : (
      <Banner tone="info">{t('driver.detail.loadingNotice')}</Banner>
    )
  }

  if (detail.status === 'IN_TRANSIT') {
    return (
      <Button onPress={() => router.push(tripPath(detail.id))}>
        {t('driver.detail.continueDelivery')}
      </Button>
    )
  }

  if (detail.status === 'DELIVERED') {
    return (
      <Button variant="secondary" onPress={() => router.push(tripPath(detail.id))}>
        {t('driver.detail.viewSummary')}
      </Button>
    )
  }

  return null
}
