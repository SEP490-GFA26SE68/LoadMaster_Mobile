import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'

function handlingInfo(handlingClass: string | undefined, fragile: boolean | undefined, t: ReturnType<typeof useT>) {
  const effective = handlingClass === 'STANDARD' && fragile ? 'FRAGILE' : handlingClass || (fragile ? 'FRAGILE' : 'STANDARD')
  switch (effective) {
    case 'FRAGILE':
      return { label: t('driver.detail.handling.FRAGILE'), tone: 'danger' as const }
    case 'REFRIGERATED':
      return { label: t('driver.detail.handling.REFRIGERATED'), tone: 'cyan' as const }
    case 'HAZARDOUS':
      return { label: t('driver.detail.handling.HAZARDOUS'), tone: 'danger' as const }
    case 'HIGH_VALUE':
      return { label: t('driver.detail.handling.HIGH_VALUE'), tone: 'warning' as const }
    default:
      return { label: t('driver.detail.handling.STANDARD'), tone: 'neutral' as const }
  }
}

function packageStatusInfo(status: string | undefined, t: ReturnType<typeof useT>) {
  switch (status) {
    case 'LOADED':
      return { label: t('driver.detail.packageStatus.LOADED'), tone: 'azure' as const }
    case 'DELIVERED':
      return { label: t('driver.detail.packageStatus.DELIVERED'), tone: 'success' as const }
    case 'RETURNED':
      return { label: t('driver.detail.packageStatus.RETURNED'), tone: 'warning' as const }
    case 'CANCELLED':
      return { label: t('driver.detail.packageStatus.CANCELLED'), tone: 'danger' as const }
    case 'PLANNED':
      return { label: t('driver.detail.packageStatus.PLANNED'), tone: 'cyan' as const }
    case 'PENDING':
      return { label: t('driver.detail.packageStatus.PENDING'), tone: 'neutral' as const }
    default:
      return undefined
  }
}

/**
 * Một kiện của điểm: dòng ngăn bằng đường mảnh, không khung. Dòng đầu là mã kiện (JetBrains Mono) và khối lượng; dưới là tên, chip loại hàng /
 * trạng thái, kích thước, loại kiện và ghi chú.
 */
export function PackageRow({ pkg }: { readonly pkg: DriverTripDetailStop['packages'][number] }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const handling = handlingInfo(pkg.handlingClass, pkg.fragile, t)
  const extraFragile = pkg.fragile && pkg.handlingClass && pkg.handlingClass !== 'FRAGILE' && pkg.handlingClass !== 'STANDARD'
  const pkgStatus = packageStatusInfo(pkg.status, t)
  const dims =
    pkg.lengthCm !== undefined && pkg.widthCm !== undefined && pkg.heightCm !== undefined
      ? `${Math.round(pkg.lengthCm)} × ${Math.round(pkg.widthCm)} × ${Math.round(pkg.heightCm)} cm`
      : undefined
  const code = pkg.barcode || pkg.code
  const showName = pkg.name !== undefined && pkg.name !== '' && pkg.name !== code
  const showType = pkg.packageTypeName && pkg.packageTypeName !== pkg.name

  return (
    <View style={styles.row}>
      <View style={styles.head}>
        <AppText variant="label" font="mono" style={styles.code}>
          {code}
        </AppText>
        {pkg.weightKg !== undefined ? (
          <AppText variant="label" style={styles.weight}>
            {format.weight(pkg.weightKg)}
          </AppText>
        ) : null}
      </View>
      {showName ? <AppText>{pkg.name}</AppText> : null}

      <View style={styles.chips}>
        <Chip tone={handling.tone} label={handling.label} />
        {extraFragile ? <Chip tone="danger" label={t('driver.detail.handling.FRAGILE')} /> : null}
        {pkgStatus ? <Chip tone={pkgStatus.tone} label={pkgStatus.label} /> : null}
      </View>

      {dims ? (
        <AppText variant="meta" color={colors.text2} style={styles.tabular}>
          {t('driver.detail.packageDimensions', { dims })}
        </AppText>
      ) : null}
      {showType ? (
        <AppText variant="meta" color={colors.text2}>
          {t('driver.detail.packageType', { type: pkg.packageTypeName })}
        </AppText>
      ) : null}
      {pkg.note ? (
        <AppText variant="meta" color={colors.text2}>
          {t('driver.detail.packageNote', { note: pkg.note })}
        </AppText>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: { gap: space[1], paddingVertical: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space[3] },
  code: { flexShrink: 1, fontVariant: ['tabular-nums'] },
  weight: { flexShrink: 0, fontVariant: ['tabular-nums'] },
  tabular: { fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
}))
