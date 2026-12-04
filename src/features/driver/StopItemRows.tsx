import { CircleCheck, CloudUpload, Package, TriangleAlert, Undo2, type LucideIcon } from 'lucide-react-native'
import { memo } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { StopItem } from './driver-model'

function handlingChipInfo(handlingClass: string | undefined, fragile: boolean | undefined, t: ReturnType<typeof useT>) {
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

/**
 * Một dòng kiện cần dỡ, cao tối thiểu 80 (như `DeliveryItemRow` của web): dòng ngăn bằng đường mảnh, không nền màu, không vạch nhấn. Dòng đầu
 * là mã in trên nhãn (JetBrains Mono) và thứ tự dỡ, kiện cần dỡ kế tiếp có thêm chip "Dỡ tiếp theo"; dưới là tên, khối lượng, loại hàng,
 * kích thước, loại thùng, ghi chú, vị trí trên thùng xe và trạng thái đối chiếu / sự cố (icon + chữ).
 */
export const DeliveryItemRow = memo(function DeliveryItemRow({
  item,
  last,
  isNext = false,
}: {
  item: StopItem
  last: boolean
  /** Kiện cần dỡ kế tiếp theo đúng thứ tự LIFO. */
  isNext?: boolean
}) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const issue = item.issueKind
  const handling = handlingChipInfo(item.handlingClass, item.fragile, t)
  const extraFragile = item.fragile && item.handlingClass && item.handlingClass !== 'FRAGILE' && item.handlingClass !== 'STANDARD'
  const dims =
    item.lengthCm !== undefined && item.widthCm !== undefined && item.heightCm !== undefined
      ? `${Math.round(item.lengthCm)} × ${Math.round(item.widthCm)} × ${Math.round(item.heightCm)} cm`
      : undefined
  const showType = item.packageTypeName && item.packageTypeName !== item.name
  const next = isNext && !item.unloaded && issue === undefined

  return (
    <View style={[styles.row, last && styles.last]}>
      <View style={styles.head}>
        <View style={styles.codeGroup}>
          <AppText variant="label" font="mono" style={styles.codeText}>
            {item.label}
          </AppText>
          <AppText variant="meta" color={colors.text3} style={styles.code}>
            {t('driver.item.order', { order: item.unloadingOrder })}
          </AppText>
        </View>
        {next ? <Chip tone="cyan" label={t('driver.item.next')} /> : null}
      </View>

      <View style={styles.nameRow}>
        <AppText style={styles.flexShrink}>{item.name}</AppText>
        {item.weightKg !== undefined ? (
          <AppText variant="label" color={colors.text2} style={styles.code}>
            {format.weight(item.weightKg)}
          </AppText>
        ) : null}
      </View>

      <View style={styles.chipsRow}>
        <Chip tone={handling.tone} label={handling.label} />
        {extraFragile ? <Chip tone="danger" label={t('driver.detail.handling.FRAGILE')} /> : null}
      </View>

      {dims ? (
        <AppText variant="meta" color={colors.text2} style={styles.code}>
          {t('driver.detail.packageDimensions', { dims })}
        </AppText>
      ) : null}

      {showType ? (
        <AppText variant="meta" color={colors.text2}>
          {t('driver.detail.packageType', { type: item.packageTypeName })}
        </AppText>
      ) : null}

      {item.note ? (
        <AppText variant="meta" color={colors.text2}>
          {t('driver.detail.packageNote', { note: item.note })}
        </AppText>
      ) : null}

      {item.place === undefined ? null : (
        <Line icon={Package} color={colors.text3}>
          {t('driver.item.where', { area: t(`driver.item.area.${item.place.area}`), layer: t(`driver.item.layer.${item.place.layer}`) })}
        </Line>
      )}
      {item.unloaded ? (
        <Line icon={CircleCheck} color={badgeTones.success.fg} strong>
          {item.via === undefined ? t('driver.item.done') : t(`driver.scan.via.${item.via}`)}
        </Line>
      ) : null}
      {item.rejectedReason === undefined ? null : <Rejected reason={item.rejectedReason} />}
      {issue === undefined ? null : (
        <Line icon={TriangleAlert} color={badgeTones.warning.fg} strong>
          {t('driver.item.issue', { kind: t(`common.deliveryIssueKinds.${issue}`) })}
        </Line>
      )}
      {item.returned ? (
        <Line icon={Undo2} color={badgeTones.warning.fg} strong>
          {t('driver.item.returned')}
        </Line>
      ) : null}
      {item.queued ? (
        <Line icon={CloudUpload} color={colors.text2}>
          {t('driverOffline.itemQueued')}
        </Line>
      ) : null}
    </View>
  )
})

/** Lý do điều phối viên từ chối xác nhận tay: đọc ngay khi xuất hiện. */
function Rejected({ reason }: { reason: string }) {
  const { colors } = useTheme()
  const t = useT()
  return (
    <View accessibilityRole="alert">
      <Line icon={TriangleAlert} color={colors.danger} strong>
        {t('driver.confirms.rejected', { reason })}
      </Line>
    </View>
  )
}

function Line({ icon: Icon, color, strong = false, children }: { icon: LucideIcon; color: string; strong?: boolean; children: string }) {
  const styles = useStyles()
  return (
    <View style={styles.line}>
      <Icon color={color} size={16} strokeWidth={1.5} style={styles.icon} />
      <AppText variant={strong ? 'label' : 'body'} color={color} style={styles.flex}>
        {children}
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: {
    minHeight: 80,
    justifyContent: 'center',
    gap: space[1],
    paddingVertical: space[3],
    paddingHorizontal: space[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  last: { borderBottomWidth: 0 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  codeGroup: { flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space[2] },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space[3] },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  flexShrink: { flexShrink: 1 },
  codeText: { flexShrink: 1, fontVariant: ['tabular-nums'] },
  code: { flexShrink: 0, fontVariant: ['tabular-nums'] },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 4 },
  flex: { flex: 1 },
}))
