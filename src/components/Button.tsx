import type { LucideIcon } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, type PressableProps, type ViewStyle } from 'react-native'

import { useT } from '@/lib/i18n'
import { createStyles, useTheme, type Theme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

import { AppText } from './AppText'
import { useWritesBlocked } from './OfflineGate'

type Variant = 'primary' | 'secondary' | 'danger' | 'skySolid'

type Look = { readonly rest: ViewStyle; readonly pressed: ViewStyle; readonly text: string }

/** Mỗi màn đúng một nút `primary`. `skySolid` là nút phụ trên dải trời (nền đặc, không kính). */
const looksOf = (colors: Theme['colors']): Record<Variant, Look> => ({
  primary: { rest: { backgroundColor: colors.primaryFill, borderColor: colors.primaryFillBorder }, pressed: { backgroundColor: colors.primaryFillPressed }, text: colors.onPrimary },
  secondary: { rest: { backgroundColor: colors.bg, borderColor: colors.border }, pressed: { backgroundColor: colors.surface, borderColor: colors.lineStrong }, text: colors.text },
  danger: { rest: { backgroundColor: colors.dangerFill, borderColor: colors.dangerFill }, pressed: { backgroundColor: colors.dangerFillPressed }, text: colors.onDanger },
  skySolid: { rest: { backgroundColor: colors.skySolid, borderColor: colors.skySolidBorder }, pressed: { backgroundColor: colors.skySolidPressed }, text: colors.skyText },
})

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode
  variant?: Variant
  /** Đang gửi: nút giữ nguyên bề rộng, hiện vòng quay và không nhận bấm. */
  loading?: boolean
  style?: ViewStyle
  /** Icon trước chữ (Lucide, nét 1,5, cỡ 20), cùng màu chữ. Không đặt icon trong `children`: chữ của nút nằm trong một `Text`. */
  icon?: LucideIcon
  /** Icon sau chữ: mũi tên "đi tiếp". */
  trailingIcon?: LucideIcon
  /**
   * Nút gửi lệnh ghi (hoặc mở bước ghi): màn trong `OfflineGate` mà máy mất mạng thì nút mờ, gợi ý nói lý do. `queued`: lệnh vào được hàng
   * chờ của máy, nên màn có hàng chờ thì nút vẫn bấm được.
   */
  write?: boolean | 'queued'
}

/** Nút cao 56 (vùng chạm tối thiểu của app). Nhấn chỉ đổi màu nền: không phóng to, không nhấc lên. */
export function Button({ children, variant = 'primary', loading = false, disabled: disabledProp = false, write = false, style, icon: Icon, trailingIcon: TrailingIcon, accessibilityHint, ...rest }: ButtonProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const blockedOffline = useWritesBlocked(write === 'queued')
  const offline = blockedOffline && write !== false
  const disabled = Boolean(disabledProp) || offline
  const look = looksOf(colors)[variant]
  const blocked = disabled || loading
  const color = disabled ? colors.textDisabled : look.text
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      accessibilityHint={offline ? t('common.offline.writeBlocked') : accessibilityHint}
      {...rest}
      style={({ pressed }) => [styles.base, look.rest, pressed && look.pressed, disabled && styles.disabled, style]}>
      {loading ? <ActivityIndicator color={look.text} /> : Icon === undefined ? null : <Icon color={color} size={20} strokeWidth={1.5} />}
      <AppText variant="label" color={color} style={styles.label}>
        {children}
      </AppText>
      {TrailingIcon === undefined ? null : <TrailingIcon color={color} size={20} strokeWidth={1.5} />}
    </Pressable>
  )
}

const useStyles = createStyles(({ colors }) => ({
  base: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], paddingHorizontal: space[4], borderRadius: radius.md, borderWidth: 1 },
  // Chữ dài (cỡ chữ lớn của máy) co lại nhường chỗ cho icon rồi xuống dòng, các dòng căn giữa — không tràn vào lề của nút
  label: { flexShrink: 1, textAlign: 'center' },
  disabled: { backgroundColor: colors.border, borderColor: colors.border },
}))
