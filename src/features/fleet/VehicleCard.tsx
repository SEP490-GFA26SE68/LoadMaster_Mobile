import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { LinkCard } from '@/components/LinkCard'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { vehiclePath } from './fleet-routes'
import type { VehicleItem } from './fleet-model'
import { VehicleStatusChip, vehicleStatusLabel } from './VehicleStatusChip'

/**
 * Một xe ở danh sách: tên kèm biển số, trạng thái, loại xe · tải trọng khi nguồn có, rồi chuyến đang dùng hay lần bảo dưỡng đang mở. Cả
 * thẻ là một nút mở thông số xe; tên đọc của nút gồm đủ các ý trên.
 */
export function VehicleCard({ item }: { item: VehicleItem }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const facts = [
    ...(item.typeName === null ? [] : [item.typeName]),
    ...(item.payloadKg === null ? [] : [t('companyFleet.list.payload', { weight: format.weight(item.payloadKg) })]),
  ]
  const note =
    item.tripId !== null
      ? t('companyFleet.list.trip', { trip: item.tripId })
      : item.maintenance !== null
        ? [t('companyFleet.list.maintenanceSince', { date: format.date(item.maintenance.since) }), item.maintenance.note].filter(Boolean).join(' · ')
        : null
  const spoken = [item.name, vehicleStatusLabel(item.status, t), ...facts, ...(note === null ? [] : [note])].join(', ')

  return (
    <LinkCard label={spoken} hint={t('companyFleet.list.openHint')} onPress={() => router.push(vehiclePath(item.id))}>
      <AppText variant="heading">{item.name}</AppText>
      <View style={styles.row}>
        <VehicleStatusChip status={item.status} />
      </View>
      {facts.length === 0 ? null : (
        <AppText color={colors.text2} style={styles.number}>
          {facts.join(' · ')}
        </AppText>
      )}
      {note === null ? null : (
        <AppText color={colors.text2} numberOfLines={3} style={styles.number}>
          {note}
        </AppText>
      )}
    </LinkCard>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  number: { fontVariant: ['tabular-nums'] },
})
