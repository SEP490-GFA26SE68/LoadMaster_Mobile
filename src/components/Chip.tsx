import { View } from 'react-native'

import { darkBadgeTones } from '@/theme/dark'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, type BadgeTone } from '@/theme/tokens'

import { AppText } from './AppText'

/**
 * Chip trạng thái: nền tint, chấm cùng màu chữ, chữ 14 (`meta`). Màu luôn đi kèm chữ — chip không bao giờ chỉ là một chấm màu. `onSky`: chip
 * đặt trên dải trời (luôn tối) dùng tông của bảng tối ở mọi chế độ màu.
 */
export function Chip({ tone, label, onSky = false }: { tone: BadgeTone; label: string; onSky?: boolean }) {
  const { badgeTones } = useTheme()
  const styles = useStyles()
  const { bg, fg } = (onSky ? darkBadgeTones : badgeTones)[tone]
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: fg }]} />
      <AppText variant="meta" color={fg}>
        {label}
      </AppText>
    </View>
  )
}

/**
 * Nhãn **MOCK RESULT** (tên riêng, không dịch): đi kèm mọi số đến từ mock — giờ đến dự kiến của mock tuyến, kết quả của mock tối ưu. Dạng
 * thẻ bo góc nhỏ có viền, khác chip trạng thái dạng viên thuốc. `onSky`: nhãn đặt trên dải trời (nền đặc tối, viền mảnh sáng).
 */
export function MockResultTag({ onSky = false }: { onSky?: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={[styles.tag, onSky && styles.tagOnSky]}>
      <AppText variant="meta" color={onSky ? colors.skyText2 : colors.text2}>
        MOCK RESULT
      </AppText>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  chip: { flexDirection: 'row', alignItems: 'center', gap: space[1], alignSelf: 'flex-start', paddingHorizontal: space[2], paddingVertical: 4, borderRadius: radius.pill },
  dot: { width: 8, height: 8, borderRadius: 4 },
  tag: { alignSelf: 'flex-start', paddingHorizontal: space[2], paddingVertical: 2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  tagOnSky: { borderColor: colors.skyTileBorder, backgroundColor: colors.sky },
}))
