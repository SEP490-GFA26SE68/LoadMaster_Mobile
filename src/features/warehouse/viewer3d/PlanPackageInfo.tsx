import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { StopDot } from '@/components/StopDot'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { serverStopText } from '../server/ServerPackageSummary'
import type { ServerPlacement } from '../warehouse-server-model'
import type { PlanOutcome } from './PlanPackageList'

/**
 * Thẻ của kiện đang chọn trên màn xem phương án: mã in trên nhãn, điểm giao (số + tên + chấm màu), kích thước khi đặt (cm), khối lượng (kg —
 * máy chủ không trả thì bỏ dòng), thứ tự xếp và kết quả trong phiên (xem phương án ngoài phiên xếp thì không có). Mỗi dòng là một khối đọc liền "nhãn: giá trị" cho trình đọc màn hình.
 * Chỉ đọc: không nút ghi nào.
 */
export function PlanPackageInfo({ placement, outcome }: { placement: ServerPlacement; outcome?: PlanOutcome }) {
  const t = useT()
  const format = useFormat()
  const cm = (value: number) => format.lengthValue(value)
  const stop = serverStopText(placement, t)
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header" numberOfLines={2}>
        {placement.name}
      </AppText>
      <View style={styles.grid}>
        <Fact label={t('warehouse3d.info.code')} value={placement.packageCode ?? placement.packageId ?? placement.id} code />
        {stop === '' ? null : (
          <Fact label={t('warehouse3d.info.stop')} value={stop}>
            {placement.stopSequence === null ? null : <StopDot number={placement.stopSequence} />}
          </Fact>
        )}
        <Fact
          label={t('warehouse3d.info.size')}
          value={t('serverWarehouse.session.sizeValue', { length: cm(placement.lengthCm), width: cm(placement.widthCm), height: cm(placement.heightCm) })}
          code
        />
        {placement.weightKg === null ? null : <Fact label={t('warehouse3d.info.weight')} value={format.weight(placement.weightKg)} code />}
        <Fact label={t('warehouse3d.info.sequence')} value={String(placement.sequence)} code />
        {outcome === undefined ? null : <Fact label={t('warehouse3d.info.outcome')} value={t(`serverWarehouse.session.outcomes.${outcome}`)} />}
      </View>
    </Card>
  )
}

function Fact({ label, value, code = false, children }: { label: string; value: string; code?: boolean; children?: ReactNode }) {
  const { colors } = useTheme()
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.fact}>
      <AppText color={colors.text3}>{label}</AppText>
      <View style={styles.value}>
        {children}
        <AppText variant="label" font={code ? 'mono' : undefined} style={[styles.flex, code && styles.code]}>
          {value}
        </AppText>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space[4], rowGap: space[3] },
  fact: { flexGrow: 1, flexBasis: '40%', minWidth: 0, gap: 2 },
  value: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  flex: { flexShrink: 1 },
  code: { fontVariant: ['tabular-nums'] },
})
