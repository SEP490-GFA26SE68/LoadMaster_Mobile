import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Fact } from '@/components/Fact'
import { useAuth, useCan } from '@/features/auth/AuthProvider'
import { hasScreen } from '@/features/auth/landing'
import { HandlingClassChip, PackageFlagTag, PackageStatusChip } from '@/features/lookup/package-look'
import { requirementPath } from '@/features/requirements/requirement-routes'
import { tripDetailPath } from '@/features/trips/trip-routes'
import { useFormat, useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

import type { PackageDetail } from './packages-model'
import { usePackagesCapabilities } from './usePackagesQueries'

/**
 * Thông tin của kiện, cùng nhãn và chip với thẻ kiện của Tra cứu; mục nguồn không có thì không có dòng. Yêu cầu giao và chuyến mở được khi
 * hai màn đó đọc cùng nguồn và người xem có màn đó (nhân viên kho thì không).
 */
export function PackageFactsCard({ detail }: { detail: PackageDetail }) {
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const can = useCan()
  const { user } = useAuth()
  const { tripLinks, requirementLinks } = usePackagesCapabilities()
  const { requirementId, trip } = detail
  const status = t(`common.packageStatuses.${detail.status}`)

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('companyPackages.detail.facts')}
      </AppText>
      {detail.flags.length === 0 ? null : <AppText>{t('lookup.flagNote')}</AppText>}
      <View>
        <Fact label={t('companyPackages.detail.status')} value={status}>
          <View style={styles.chips}>
            <PackageStatusChip status={detail.status} />
          </View>
        </Fact>
        <Fact
          label={t('lookup.fields.flags')}
          value={detail.flags.length === 0 ? t('lookup.fields.noFlags') : detail.flags.map((flag) => t(`common.packageFlags.${flag}`)).join(', ')}>
          {detail.flags.length === 0 ? undefined : (
            <View style={styles.chips}>
              {detail.flags.map((flag) => (
                <PackageFlagTag key={flag} flag={flag} />
              ))}
            </View>
          )}
        </Fact>
        {detail.name === null ? null : <Fact label={t('companyPackages.detail.name')} value={detail.name} />}
        <Fact label={t('lookup.fields.poolId')} value={detail.id} code />
        <Fact label={t('lookup.fields.senderCode')} value={detail.packageCode} code />
        {detail.barcode === null ? null : <Fact label={t('companyPackages.detail.barcode')} value={detail.barcode} code />}
        {detail.qrToken === null ? null : <Fact label={t('lookup.fields.qrToken')} value={detail.qrToken} code />}
        <Fact label={t('lookup.fields.dimensions')} value={format.dimensions(detail.lengthCm, detail.widthCm, detail.heightCm)} code />
        <Fact label={t('lookup.fields.weight')} value={format.weight(detail.weightKg)} code />
        <Fact label={t('lookup.fields.handlingClass')} value={t(`common.handlingClasses.${detail.handlingClass}`)}>
          <HandlingClassChip handlingClass={detail.handlingClass} />
        </Fact>
        {detail.typeName === null ? null : <Fact label={t('companyPackages.detail.type')} value={detail.typeName} />}
        {detail.destination === '' ? null : <Fact label={t('lookup.fields.destination')} value={detail.destination} />}
        {detail.customerName === null ? null : <Fact label={t('companyPackages.detail.customer')} value={detail.customerName} />}
        {detail.note === null ? null : <Fact label={t('companyPackages.detail.note')} value={detail.note} />}
        <Fact
          label={t('companyPackages.detail.requirement')}
          value={requirementId ?? t('companyPackages.detail.noRequirement')}
          code={requirementId !== null}
        />
        {trip === undefined ? null : (
          <Fact
            label={t('lookup.fields.trip')}
            value={trip === null ? t('lookup.fields.notInTrip') : `${trip.id}, ${trip.name}`}
            code={trip !== null}
          />
        )}
        {trip?.stop ? <Fact label={t('lookup.fields.stop')} value={t('lookup.fields.stopValue', trip.stop)} /> : null}
      </View>
      {requirementId !== null && requirementLinks && hasScreen(user?.role, 'company-requirements') ? (
        <Button variant="secondary" onPress={() => router.push(requirementPath(requirementId))}>
          {t('companyPackages.detail.openRequirement', { id: requirementId })}
        </Button>
      ) : null}
      {trip && tripLinks && can('trips.view') ? (
        <Button variant="secondary" onPress={() => router.push(tripDetailPath(trip.id))}>
          {t('companyPackages.detail.openTrip', { trip: trip.id })}
        </Button>
      ) : null}
    </Card>
  )
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] } })
