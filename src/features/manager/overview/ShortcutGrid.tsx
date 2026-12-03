import { useRouter } from 'expo-router'
import { ChevronRight } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useCan } from '@/features/auth/AuthProvider'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space, TOUCH } from '@/theme/tokens'

import { visibleShortcuts, type Shortcut } from '../shortcuts'

/**
 * Lối tắt ở đầu phần dưới của tab Tổng quan: một thẻ, mỗi dòng một nút mở một màn chỉ xem — icon nhỏ (không ô màu), tên, mũi tên — các
 * dòng ngăn nhau bằng đường mảnh, cao ít nhất 56. Dòng thiếu quyền hay nguồn không có thì không vẽ; không còn dòng nào thì không có thẻ.
 * Không phụ thuộc số liệu của kỳ nên hiện cả khi số đang tải, lỗi hay kỳ không có chuyến.
 */
export function ShortcutGrid({ shortcuts }: { readonly shortcuts: readonly Shortcut[] }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const router = useRouter()
  const rows = visibleShortcuts(shortcuts, useCan())
  if (rows.length === 0) return null
  return (
    <View style={styles.card}>
      {rows.map(({ label, href, icon: Icon }, index) => {
        const text = t(`overview.shortcuts.${label}`)
        return (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={text}
            onPress={() => router.push(href)}
            style={({ pressed }) => [styles.row, index > 0 && styles.divided, pressed && styles.pressed]}>
            <Icon color={colors.text2} size={20} strokeWidth={1.5} />
            <AppText variant="label" style={styles.text}>
              {text}
            </AppText>
            <ChevronRight color={colors.text3} size={20} strokeWidth={1.5} />
          </Pressable>
        )
      })}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  card: {
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...shadow.card,
  },
  row: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[3] },
  divided: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  pressed: { backgroundColor: colors.surface },
  text: { flex: 1 },
}))
