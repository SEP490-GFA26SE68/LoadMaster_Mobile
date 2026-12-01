import { Check } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space, TOUCH } from '@/theme/tokens'

type CheckCardProps = {
  /** Câu đọc của cả thẻ: đủ mọi ý đang hiện. */
  label: string
  hint: string
  checked: boolean
  onPress: () => void
  children: ReactNode
}

/** Thẻ chọn một mục của danh sách: cùng dáng với `LinkCard`, cả thẻ là một ô chọn. */
export function CheckCard({ label, hint, checked, onPress, children }: CheckCardProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.card, checked && styles.checked, pressed && styles.pressed]}>
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Check color={colors.bg} size={20} strokeWidth={2} /> : null}
      </View>
      <View style={styles.body}>{children}</View>
    </Pressable>
  )
}

const useStyles = createStyles(({ colors }) => ({
  card: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...shadow.card,
  },
  checked: { borderColor: colors.primary },
  pressed: { backgroundColor: colors.surface },
  box: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  body: { flex: 1, gap: space[2] },
}))
