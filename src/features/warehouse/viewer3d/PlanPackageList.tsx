import { memo } from 'react'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { StopDot } from '@/components/StopDot'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import { OUTCOME_TONE } from '../server/ServerPlacementCard'
import type { ServerLoadingSession, ServerPlacement } from '../warehouse-server-model'

/** Kết quả của một kiện trong phiên xếp; kiện kho chưa ghi gì là "Chưa xếp". */
export type PlanOutcome = 'confirmed' | 'deviation' | 'damaged' | 'pending'

export function planOutcome(session: ServerLoadingSession, placementId: string): PlanOutcome {
  return session.outcomes[placementId] ?? 'pending'
}

type RowProps = {
  placement: ServerPlacement
  /** Vắng khi xem phương án ngoài phiên xếp: không có kết quả nào để nói. */
  outcome?: PlanOutcome
  selected: boolean
  onPress: (id: string) => void
}

/**
 * Một dòng của danh sách kiện trong phương án: thứ tự xếp, tên, mã in trên nhãn, điểm giao (chấm màu kèm số) và kết quả bằng chữ. Chạm dòng
 * là chọn kiện đó trên khung 3D; dòng đang chọn có nền `primaryBg` và báo `selected` cho trình đọc màn hình. `memo` theo giá trị: đổi kiện
 * đang chọn chỉ vẽ lại hai dòng.
 */
export const PlanPackageRow = memo(function PlanPackageRow({ placement, outcome, selected, onPress }: RowProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onPress(placement.id)}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}>
      <AppText color={colors.text3} style={styles.sequence}>
        {placement.sequence}
      </AppText>
      <View style={styles.text}>
        <AppText variant={selected ? 'label' : 'body'} numberOfLines={2}>
          {placement.name}
        </AppText>
        <View style={styles.meta}>
          {placement.stopSequence === null ? null : <StopDot number={placement.stopSequence} />}
          <AppText color={colors.text2} font="mono" style={styles.code} numberOfLines={1}>
            {placement.packageCode ?? placement.packageId ?? placement.id}
          </AppText>
        </View>
      </View>
      {outcome === undefined ? null : <Chip tone={OUTCOME_TONE[outcome]} label={t(`serverWarehouse.session.outcomes.${outcome}`)} />}
    </Pressable>
  )
})

const useStyles = createStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: TOUCH,
    paddingVertical: space[2],
    paddingHorizontal: space[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
    backgroundColor: colors.bg,
  },
  selected: { backgroundColor: colors.primaryBg },
  pressed: { backgroundColor: colors.surface },
  sequence: { width: 32, textAlign: 'right', fontVariant: ['tabular-nums'] },
  text: { flex: 1, minWidth: 0, gap: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  code: { flexShrink: 1, fontVariant: ['tabular-nums'] },
}))
