import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { LinkCard } from '@/components/LinkCard'
import { PRIORITY_TONE, REQUIREMENT_STATUS_TONE } from '@/features/trips/detail/looks'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { requirementPath } from './requirement-routes'
import type { RequirementItem } from './requirements-model'

/**
 * Một yêu cầu giao ở danh sách (một dòng của bảng trên web): mã cùng trạng thái và ưu tiên, điểm đến, địa chỉ và khách hàng khi có, hạn ·
 * số kiện, chuyến đang giữ. Cả thẻ là một nút mở chi tiết; tên đọc của nút gồm đủ các ý trên.
 */
export function RequirementCard({ item }: { item: RequirementItem }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const status = t(`companyTrips.requirements.status.${item.status}`)
  const priority = t(`companyTrips.priority.${item.priority}`)
  const deadline = t('companyTrips.requirements.deadline', { time: format.time(item.deadline), date: format.date(item.deadline) })
  const packages = t('companyTrips.packageCount', { count: item.packageCount })
  const trip = item.tripId === null ? null : t('companyRequirements.list.trip', { trip: item.tripId })
  const spoken = [
    item.id,
    item.destinationName,
    ...(item.address === null ? [] : [item.address]),
    ...(item.customerName === null ? [] : [item.customerName]),
    status,
    t('companyRequirements.list.priority', { priority }),
    deadline,
    packages,
    ...(trip === null ? [] : [trip]),
  ].join(', ')

  return (
    <LinkCard label={spoken} hint={t('companyRequirements.list.openHint')} onPress={() => router.push(requirementPath(item.id))}>
      <View style={styles.row}>
        <AppText variant="label" style={styles.number}>
          {item.id}
        </AppText>
        <Chip tone={REQUIREMENT_STATUS_TONE[item.status]} label={status} />
        <Chip tone={PRIORITY_TONE[item.priority]} label={priority} />
      </View>
      <AppText variant="heading">{item.destinationName}</AppText>
      {item.address === null ? null : (
        <AppText color={colors.text2} numberOfLines={2}>
          {item.address}
        </AppText>
      )}
      {item.customerName === null ? null : <AppText color={colors.text2}>{item.customerName}</AppText>}
      <AppText color={colors.text2} style={styles.number}>
        {[deadline, packages, ...(trip === null ? [] : [trip])].join(' · ')}
      </AppText>
    </LinkCard>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  number: { fontVariant: ['tabular-nums'] },
})
