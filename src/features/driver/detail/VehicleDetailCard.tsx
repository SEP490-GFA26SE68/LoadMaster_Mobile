import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripDetail } from '../driver-model'
import { DetailAccordion } from './DetailAccordion'
import { DetailRow } from './DetailRow'

/**
 * Xe của chuyến: đóng sẵn, dòng tóm tắt là biển số (JetBrains Mono) và loại xe; mở ra là các dòng nhãn — giá trị ngăn bằng đường mảnh. Tải
 * trọng sử dụng là chip có chữ (hổ phách khi gần đầy, đỏ khi quá tải).
 */
export function VehicleDetailCard({ detail }: { readonly detail: DriverTripDetail }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const { vehicle } = detail

  const payloadUtilization =
    vehicle?.maxPayloadKg && detail.totalWeightKg !== undefined ? Math.round((detail.totalWeightKg / vehicle.maxPayloadKg) * 100) : undefined

  const dimensions =
    vehicle?.innerLengthCm && vehicle.innerWidthCm && vehicle.innerHeightCm
      ? `${format.decimal(vehicle.innerLengthCm / 100)} × ${format.decimal(vehicle.innerWidthCm / 100)} × ${format.decimal(vehicle.innerHeightCm / 100)} m`
      : undefined

  const plate = vehicle?.licensePlate
  const typeName = vehicle?.typeName ?? vehicle?.name
  const summary = plate ? (
    <AppText color={colors.text2} numberOfLines={1}>
      <AppText font="mono" color={colors.text2} style={styles.code}>
        {plate}
      </AppText>
      {typeName ? ` · ${typeName}` : ''}
    </AppText>
  ) : undefined

  return (
    <DetailAccordion title={t('driver.detail.vehicleInfo')} summary={summary}>
      {vehicle ? (
        <View>
          <DetailRow label={t('driver.detail.licensePlateLabel')} value={vehicle.licensePlate} code />
          {vehicle.typeName ? (
            <DetailRow label={t('driver.detail.vehicleType')} value={vehicle.typeName} divided />
          ) : vehicle.name ? (
            <DetailRow label={t('driver.detail.vehicleNameLabel')} value={vehicle.name} divided />
          ) : null}
          {dimensions ? <DetailRow label={t('driver.detail.cargoDimensions')} value={dimensions} divided /> : null}
          {vehicle.maxVolumeM3 ? <DetailRow label={t('driver.detail.cargoVolume')} value={format.volumeM3(vehicle.maxVolumeM3 * 1_000_000)} divided /> : null}
          {vehicle.maxPayloadKg ? (
            <DetailRow label={t('driver.detail.maxPayloadLabel')} divided>
              <View style={styles.payload}>
                <AppText variant="label" style={styles.code}>
                  {format.weight(vehicle.maxPayloadKg)}
                </AppText>
                {payloadUtilization !== undefined ? (
                  <Chip
                    tone={payloadUtilization > 100 ? 'danger' : payloadUtilization > 85 ? 'warning' : 'neutral'}
                    label={t('driver.detail.payloadUtilization', { percent: payloadUtilization })}
                  />
                ) : null}
              </View>
            </DetailRow>
          ) : null}
        </View>
      ) : (
        <AppText color={colors.text3}>--</AppText>
      )}
    </DetailAccordion>
  )
}

const useStyles = createStyles(() => ({
  code: { fontVariant: ['tabular-nums'] },
  payload: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: space[2] },
}))
