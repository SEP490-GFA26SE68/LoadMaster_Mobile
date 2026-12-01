import { useRouter } from 'expo-router'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useCan } from '@/features/auth/AuthProvider'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, shadow, space, TOUCH } from '@/theme/tokens'

import { visibleShortcuts, type Shortcut } from '../shortcuts'

/**
 * Lưới lối tắt ở đầu tab Tổng quan: mỗi ô một nút mở một màn chỉ xem. Ô thiếu quyền hay nguồn không có thì không vẽ; không còn ô nào thì
 * không có lưới. Không phụ thuộc số liệu của kỳ nên hiện cả khi số đang tải, lỗi hay kỳ không có chuyến. Hai cột, và ô tự xuống hàng
 * riêng khi chữ lớn làm hai ô không vừa một hàng.
 */
export function ShortcutGrid({ shortcuts }: { readonly shortcuts: readonly Shortcut[] }) {
  const { badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const router = useRouter()
  const tiles = visibleShortcuts(shortcuts, useCan())
  if (tiles.length === 0) return null
  return (
    <View style={styles.grid}>
      {tiles.map(({ label, href, icon: Icon }) => {
        const text = t(`overview.shortcuts.${label}`)
        return (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={text}
            onPress={() => router.push(href)}
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
            <View style={styles.glyph}>
              <Icon color={badgeTones.cyan.fg} size={20} strokeWidth={1.5} />
            </View>
            <AppText variant="label" style={styles.text}>
              {text}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}

const useStyles = createStyles(({ colors, badgeTones }) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    padding: space[3],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...shadow.card,
  },
  pressed: { backgroundColor: colors.surface, borderColor: colors.lineStrong },
  glyph: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: badgeTones.cyan.bg,
  },
  text: { flex: 1 },
}))
