import { useMemo } from 'react'
import { View } from 'react-native'

import { Amount } from '@/components/Amount'
import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { FigureRow } from '@/components/FigureRow'
import { cargoSummary } from '../trip-summary'
import type { FullTripDetail } from '../trips-model'

/**
 * "Tóm tắt hàng hoá" của Chi tiết chuyến (như `CargoSummaryCard` của web): tổng kiện, thể tích, khối lượng trên một hàng kẻ mảnh, rồi tải
 * trọng và thể tích sử dụng — phần trăm lớn, "đã dùng / sức chứa" của xe, thước đo — hai cột ngăn bằng đường mảnh, không ô nền. Vượt tải
 * trọng thì thước đo đỏ kèm một dòng cảnh báo bằng chữ (số giữ màu chữ: màu không nói số tốt hay xấu). Mọi số tính từ kiện của chuyến và
 * thông số xe. Chuyến đang giao hoặc đã giao thì thẻ nhường chỗ cho tiến độ giao (như web).
 */
export function CargoCard({ detail }: { detail: FullTripDetail }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const { trip, vehicle } = detail
  const summary = useMemo(() => cargoSummary(trip.packages, vehicle), [trip.packages, vehicle])
  const capacityCm3 = vehicle.innerLengthCm * vehicle.innerWidthCm * vehicle.innerHeightCm
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('trips.cargoSummary')}
      </AppText>
      <FigureRow
        figures={[
          { key: 'instances', label: t('trips.instances'), value: format.integer(summary.instances) },
          { key: 'volume', label: t('trips.volume'), value: format.volumeM3(summary.volumeCm3) },
          { key: 'weight', label: t('trips.weight'), value: format.weight(summary.weightKg) },
        ]}
      />
      <View style={styles.usages}>
        <Usage
          label={t('trips.payloadUsage')}
          percent={summary.payloadPercent}
          of={t('trips.detail.ofTotal', { used: format.weight(summary.weightKg), total: format.weight(vehicle.maxPayloadKg) })}
          over={summary.overPayload}
        />
        <View style={styles.divider} />
        <Usage
          label={t('trips.volumeUsage')}
          percent={summary.volumePercent}
          of={t('trips.detail.ofTotal', { used: format.volumeM3(summary.volumeCm3), total: format.volumeM3(capacityCm3) })}
          over={false}
        />
      </View>
      {summary.overPayload ? (
        <AppText variant="label" color={colors.danger}>
          {t('trips.overPayload')}
        </AppText>
      ) : null}
    </Card>
  )
}

function Usage({ label, percent, of, over }: { label: string; percent: number; of: string; over: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const format = useFormat()
  const value = format.percent(percent)
  const clamped = Math.min(100, Math.max(0, percent))
  return (
    <View accessible accessibilityLabel={`${label}: ${value}, ${of}`} style={styles.usage}>
      <AppText color={colors.text3}>{label}</AppText>
      <Amount value={value} variant="title" unitColor={colors.text3} />
      <AppText color={colors.text3} style={styles.number}>
        {of}
      </AppText>
      <View style={styles.meter}>
        <View style={[styles.meterFill, { width: `${clamped}%`, backgroundColor: over ? colors.dangerFill : colors.primaryFill }]} />
      </View>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  usages: { flexDirection: 'row', gap: space[3] },
  usage: { flex: 1, minWidth: 0, gap: space[1] },
  divider: { width: 1, backgroundColor: colors.lineSoft },
  meter: { height: 6, marginTop: space[1], overflow: 'hidden', borderRadius: radius.pill, backgroundColor: colors.lineSoft },
  meterFill: { height: '100%', borderRadius: radius.pill },
  number: { fontVariant: ['tabular-nums'] },
}))
