import { ChevronRight } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space, TOUCH } from '@/theme/tokens'

type LinkCardProps = {
  /** Câu đọc của cả thẻ: đủ mọi ý đang hiện. */
  label: string
  hint: string
  onPress: () => void
  /** Dòng trong một thẻ khác: không viền, không bóng riêng, chỉ đường kẻ trên. */
  flat?: boolean
  children: ReactNode
}

/** Thẻ mở một màn chi tiết: cả thẻ là một nút, mũi tên bên phải. */
export function LinkCard({ label, hint, onPress, flat = false, children }: LinkCardProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.base, flat ? styles.flat : styles.card, pressed && (flat ? styles.flatPressed : styles.pressed)]}>
      <View style={styles.body}>{children}</View>
      <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
    </Pressable>
  )
}

const useStyles = createStyles(({ colors }) => ({
  base: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  card: {
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...shadow.card,
  },
  flat: { paddingVertical: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  pressed: { backgroundColor: colors.surface, borderColor: colors.lineStrong },
  flatPressed: { backgroundColor: colors.surface },
  body: { flex: 1, gap: space[2] },
}))
