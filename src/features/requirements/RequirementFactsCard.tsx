import { useRouter } from 'expo-router'
import { View, StyleSheet } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { Fact } from '@/components/Fact'
import { PRIORITY_TONE, REQUIREMENT_STATUS_TONE } from '@/features/trips/detail/looks'
import { tripDetailPath } from '@/features/trips/trip-routes'
import { useFormat, useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

import type { RequirementDetail } from './requirements-model'
import { useRequirementsCapabilities } from './useRequirementsQueries'

/** Thông tin của yêu cầu; mục nguồn không có thì không có dòng. Chạm chuyến mở Chi tiết chuyến khi màn chuyến đọc cùng nguồn. */
export function RequirementFactsCard({ detail }: { detail: RequirementDetail }) {
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const { tripLinks } = useRequirementsCapabilities()
  const status = t(`companyTrips.requirements.status.${detail.status}`)
  const priority = t(`companyTrips.priority.${detail.priority}`)
  const { tripId } = detail

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('companyRequirements.detail.facts')}
      </AppText>
      <View>
        <Fact label={t('companyRequirements.detail.status')} value={status}>
          <Chip tone={REQUIREMENT_STATUS_TONE[detail.status]} label={status} />
        </Fact>
        <Fact label={t('companyRequirements.detail.priority')} value={priority}>
          <Chip tone={PRIORITY_TONE[detail.priority]} label={priority} />
        </Fact>
        <Fact label={t('companyRequirements.detail.deadline')} value={`${format.time(detail.deadline)} ${format.date(detail.deadline)}`} code />
        <Fact label={t('companyRequirements.detail.destination')} value={detail.destinationName} />
        {detail.address === null ? null : <Fact label={t('companyRequirements.detail.address')} value={detail.address} />}
        {detail.customerName === null ? null : <Fact label={t('companyRequirements.detail.customer')} value={detail.customerName} />}
        <Fact label={t('companyRequirements.detail.packageCount')} value={format.integer(detail.packageCount)} code />
        {detail.expectedPackageCount === null ? null : (
          <Fact label={t('companyRequirements.detail.expected')} value={format.integer(detail.expectedPackageCount)} code />
        )}
        {detail.droppedPackageCount === 0 ? null : (
          <Fact label={t('companyRequirements.detail.dropped')} value={format.integer(detail.droppedPackageCount)} code />
        )}
        <Fact label={t('companyRequirements.detail.trip')} value={tripId ?? t('companyRequirements.detail.noTrip')} code={tripId !== null} />
        {detail.note === null ? null : <Fact label={t('companyRequirements.detail.note')} value={detail.note} />}
        <Fact label={t('companyRequirements.detail.createdAt')} value={`${format.time(detail.createdAt)} ${format.date(detail.createdAt)}`} code />
      </View>
      {tripId !== null && tripLinks ? (
        <View style={styles.action}>
          <Button variant="secondary" onPress={() => router.push(tripDetailPath(tripId))}>
            {t('companyRequirements.detail.openTrip', { trip: tripId })}
          </Button>
        </View>
      ) : null}
    </Card>
  )
}

const styles = StyleSheet.create({ action: { paddingTop: space[2] } })
