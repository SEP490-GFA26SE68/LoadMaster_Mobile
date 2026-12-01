import { Truck } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { DriverTripDetail } from '../driver-model'
import { DetailAccordion } from './DetailAccordion'

export function VehicleDetailCard({ detail }: { readonly detail: DriverTripDetail }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()

  const payloadUtilization =
    detail.vehicle?.maxPayloadKg && detail.totalWeightKg !== undefined
      ? Math.round((detail.totalWeightKg / detail.vehicle.maxPayloadKg) * 100)
      : undefined

  const dimensions =
    detail.vehicle?.innerLengthCm && detail.vehicle?.innerWidthCm && detail.vehicle?.innerHeightCm
      ? `${(detail.vehicle.innerLengthCm / 100).toFixed(1)} × ${(detail.vehicle.innerWidthCm / 100).toFixed(1)} × ${(detail.vehicle.innerHeightCm / 100).toFixed(1)} m`
      : undefined

  const plate = detail.vehicle?.licensePlate
  const typeName = detail.vehicle?.typeName

  return (
    <DetailAccordion icon={Truck} tone="warning" title={t('driver.detail.vehicleInfo')} summary={plate ? `${plate}${typeName ? ` · ${typeName}` : ''}` : undefined}>
      {detail.vehicle ? (
        <View style={styles.vehicleGrid}>
          <View style={styles.vehicleRow}>
            <AppText color={colors.text3}>{t('driver.detail.licensePlateLabel')}:</AppText>
            <View style={styles.platePill}>
              <AppText variant="meta" color={badgeTones.cyan.fg} style={styles.plateText}>
                {detail.vehicle.licensePlate}
              </AppText>
            </View>
          </View>
          {detail.vehicle.typeName ? (
            <View style={styles.vehicleRow}>
              <AppText color={colors.text3}>{t('driver.detail.vehicleType')}:</AppText>
              <AppText variant="label">{detail.vehicle.typeName}</AppText>
            </View>
          ) : detail.vehicle.name ? (
            <View style={styles.vehicleRow}>
              <AppText color={colors.text3}>{t('driver.detail.vehicleNameLabel')}:</AppText>
              <AppText variant="label">{detail.vehicle.name}</AppText>
            </View>
          ) : null}
          {dimensions ? (
            <View style={styles.vehicleRow}>
              <AppText color={colors.text3}>{t('driver.detail.cargoDimensions')}:</AppText>
              <AppText variant="label">{dimensions}</AppText>
            </View>
          ) : null}
          {detail.vehicle.maxVolumeM3 ? (
            <View style={styles.vehicleRow}>
              <AppText color={colors.text3}>{t('driver.detail.cargoVolume')}:</AppText>
              <AppText variant="label">{detail.vehicle.maxVolumeM3} m³</AppText>
            </View>
          ) : null}
          {detail.vehicle.maxPayloadKg ? (
            <View style={styles.vehicleRow}>
              <AppText color={colors.text3}>{t('driver.detail.maxPayloadLabel')}:</AppText>
              <View style={styles.vehiclePayloadCol}>
                <AppText variant="label">{detail.vehicle.maxPayloadKg} kg</AppText>
                {payloadUtilization !== undefined ? (
                  <Chip
                    tone={
                      payloadUtilization > 100
                        ? 'danger'
                        : payloadUtilization > 85
                          ? 'warning'
                          : 'cyan'
                    }
                    label={t('driver.detail.payloadUtilization', {
                      percent: payloadUtilization,
                    })}
                  />
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      ) : (
        <AppText color={colors.text3}>--</AppText>
      )}
    </DetailAccordion>
  )
}

const useStyles = createStyles(({ badgeTones }) => ({
  vehicleGrid: {
    gap: space[2],
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[2],
  },
  vehiclePayloadCol: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space[2],
  },
  platePill: {
    paddingHorizontal: space[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: badgeTones.cyan.bg,
    borderWidth: 1,
    borderColor: badgeTones.cyan.border,
  },
  plateText: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
}))
