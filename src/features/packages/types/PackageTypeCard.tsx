import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { LinkCard } from '@/components/LinkCard'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { packageTypePath } from '../package-routes'

import type { PackageTypeItem } from './package-types-model'

/** Xoay được: loại cho xoay và, khi nguồn khai từng trục, còn ít nhất một trục. */
const rotates = ({ rotationAllowed, axes }: PackageTypeItem) => rotationAllowed && (axes === null || axes.x || axes.y || axes.z)

/** Một loại của danh mục: tên, mã, kích thước, khối lượng và luật xếp; chạm mở form sửa. */
export function PackageTypeCard({ item }: { item: PackageTypeItem }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const size = `${format.dimensions(item.lengthCm, item.widthCm, item.heightCm)} · ${format.weight(item.weightKg)}`
  const rules = [
    item.maxStackWeightKg > 0
      ? t('companyPackages.types.stack', { weight: format.weight(item.maxStackWeightKg) })
      : t('companyPackages.types.noStack'),
    rotates(item) ? t('companyPackages.types.rotates') : t('companyPackages.types.noRotation'),
    ...(item.fragile ? [t('companyPackages.types.fragile')] : []),
    ...(item.topLoadCapacityKgM2 === null
      ? []
      : [t('companyPackages.types.topLoadValue', { weight: format.weight(item.topLoadCapacityKgM2) })]),
  ]
  const spoken = [item.name, item.code, size, ...rules].filter((part) => part !== null).join(', ')

  return (
    <LinkCard label={spoken} hint={t('companyPackages.types.openHint')} onPress={() => router.push(packageTypePath(item.id))}>
      <View style={styles.row}>
        <AppText variant="label">{item.name}</AppText>
        {item.code === null ? null : (
          <AppText color={colors.text2} font="mono" style={styles.number}>
            {item.code}
          </AppText>
        )}
      </View>
      <AppText style={styles.number}>{size}</AppText>
      <AppText color={colors.text2}>{rules.join(' · ')}</AppText>
    </LinkCard>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  number: { fontVariant: ['tabular-nums'] },
})
