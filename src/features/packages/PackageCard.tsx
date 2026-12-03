import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { CheckCard } from '@/components/CheckCard'
import { LinkCard } from '@/components/LinkCard'
import { HandlingClassChip, PackageFlagTag, PackageStatusChip } from '@/features/lookup/package-look'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { packagePath } from './package-routes'
import type { PackageItem } from './packages-model'

type PackageCardProps = {
  item: PackageItem
  flat?: boolean
  selection?: { readonly checked: boolean; readonly onToggle: () => void }
}

/**
 * Một kiện ở danh sách Kho kiện và trong chi tiết yêu cầu giao (`flat`): mã của bên gửi cùng trạng thái và cờ, tên hàng khi có, loại hàng,
 * kích thước · khối lượng, điểm đến. Cả thẻ là một nút mở chi tiết kiện; đang chọn kiện để in nhãn (`selection`) thì là một ô chọn.
 */
export function PackageCard({ item, flat = false, selection }: PackageCardProps) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const size = `${format.dimensions(item.lengthCm, item.widthCm, item.heightCm)} · ${format.weight(item.weightKg)}`
  const spoken = [
    item.packageCode,
    ...(item.name === null ? [] : [item.name]),
    t(`common.packageStatuses.${item.status}`),
    ...item.flags.map((flag) => t(`common.packageFlags.${flag}`)),
    t(`common.handlingClasses.${item.handlingClass}`),
    size,
    ...(item.destination === '' ? [] : [item.destination]),
  ].join(', ')

  const summary = (
    <>
      <View style={styles.row}>
        <AppText variant="label" font="mono" style={styles.number}>
          {item.packageCode}
        </AppText>
        <PackageStatusChip status={item.status} />
        {item.flags.map((flag) => (
          <PackageFlagTag key={flag} flag={flag} />
        ))}
      </View>
      {item.name === null ? null : <AppText>{item.name}</AppText>}
      <View style={styles.row}>
        <HandlingClassChip handlingClass={item.handlingClass} />
        <AppText color={colors.text2} style={styles.number}>
          {size}
        </AppText>
      </View>
      {item.destination === '' ? null : (
        <AppText color={colors.text2} numberOfLines={2}>
          {item.destination}
        </AppText>
      )}
    </>
  )

  if (selection !== undefined)
    return (
      <CheckCard label={spoken} hint={t('companyPackages.select.hint')} checked={selection.checked} onPress={selection.onToggle}>
        {summary}
      </CheckCard>
    )
  return (
    <LinkCard label={spoken} hint={t('companyPackages.list.openHint')} flat={flat} onPress={() => router.push(packagePath(item.id))}>
      {summary}
    </LinkCard>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  number: { fontVariant: ['tabular-nums'] },
})
