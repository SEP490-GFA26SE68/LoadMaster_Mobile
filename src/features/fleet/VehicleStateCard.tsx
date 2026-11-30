import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Fact } from '@/components/Fact'
import { tripDetailPath } from '@/features/trips/trip-routes'
import { useFormat, useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

import type { VehicleDetail } from './fleet-model'
import { useFleetCapabilities } from './useFleetQueries'
import { VehicleStatusChip, vehicleStatusLabel } from './VehicleStatusChip'

/** Trạng thái của xe: loại xe, chuyến đang dùng (mở Chi tiết chuyến khi màn chuyến đọc cùng nguồn) hay lần bảo dưỡng đang mở. */
export function VehicleStateCard({ vehicle }: { vehicle: VehicleDetail }) {
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const { tripLinks } = useFleetCapabilities()
  const { tripId, maintenance } = vehicle

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('companyFleet.detail.state')}
      </AppText>
      <View>
        <Fact label={t('companyFleet.detail.status')} value={vehicleStatusLabel(vehicle.status, t)}>
          <VehicleStatusChip status={vehicle.status} />
        </Fact>
        {vehicle.typeName === null ? null : <Fact label={t('companyFleet.detail.type')} value={vehicle.typeName} />}
        {tripId === null ? null : <Fact label={t('companyFleet.detail.trip')} value={tripId} code />}
        {maintenance === null ? null : (
          <Fact
            label={t('companyFleet.detail.maintenanceSince')}
            value={`${format.time(maintenance.since)} ${format.date(maintenance.since)}`}
            code
          />
        )}
        {maintenance === null || maintenance.note === '' ? null : <Fact label={t('companyFleet.detail.maintenanceNote')} value={maintenance.note} />}
      </View>
      {tripId !== null && tripLinks ? (
        <View style={styles.action}>
          <Button variant="secondary" onPress={() => router.push(tripDetailPath(tripId))}>
            {t('companyFleet.detail.openTrip', { trip: tripId })}
          </Button>
        </View>
      ) : null}
    </Card>
  )
}

const styles = StyleSheet.create({ action: { paddingTop: space[2] } })
