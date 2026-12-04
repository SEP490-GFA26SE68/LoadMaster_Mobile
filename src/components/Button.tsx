import type { LucideIcon } from 'lucide-react-native'
import { useId, type ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps, type ViewStyle } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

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
      style={({ pressed }) => [styles.base, look.rest, pressed && look.pressed, variant === 'primary' && !disabled && styles.primaryLift, disabled && styles.disabled, style]}>
      {({ pressed }) => (
        <>
          {variant === 'primary' && !disabled ? <PrimaryFill pressed={pressed} /> : null}
          {loading ? <ActivityIndicator color={look.text} /> : Icon === undefined ? null : <Icon color={color} size={20} strokeWidth={1.5} />}
          <AppText variant="label" color={color} style={styles.label}>
            {children}
          </AppText>
          {TrailingIcon === undefined ? null : <TrailingIcon color={color} size={20} strokeWidth={1.5} />}
        </>
      )}
    </Pressable>
  )
}

/**
 * Nền gradient dọc của nút chính như bản web (`--primary-fill-from → --primary-fill-to`), kèm vệt sáng mảnh ở mép trên; lúc nhấn trượt xuống
 * một bậc cyan. Màu đặc `primaryFill` của nút vẫn nằm dưới làm nền dự phòng. Nút mờ không có gradient.
 */
function PrimaryFill({ pressed }: { readonly pressed: boolean }) {
  const { colors } = useTheme()
  const id = `primaryFill${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  // Nền nằm trong viền 1 px của nút: bo góc nhỏ hơn bo của nút một điểm để khớp mép trong
  const corner = radius.md - 1
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={pressed ? colors.primaryFillPressedFrom : colors.primaryFillFrom} />
          <Stop offset="1" stopColor={pressed ? colors.primaryFillPressedTo : colors.primaryFillTo} />
        </LinearGradient>
        <LinearGradient id={`${id}Shine`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.onPrimaryHighlight} />
          <Stop offset="0.06" stopColor={colors.onPrimaryHighlight} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" rx={corner} ry={corner} fill={`url(#${id})`} />
      <Rect width="100%" height="100%" rx={corner} ry={corner} fill={`url(#${id}Shine)`} />
    </Svg>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  base: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], paddingHorizontal: space[4], borderRadius: radius.md, borderWidth: 1 },
  // Quầng cyan rất nhẹ dưới nút chính (web `--primary-fill-shadow`); Android dùng độ nổi thay bóng
  primaryLift: { shadowColor: colors.primaryFill, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  // Chữ dài (cỡ chữ lớn của máy) co lại nhường chỗ cho icon rồi xuống dòng, các dòng căn giữa — không tràn vào lề của nút
  label: { flexShrink: 1, textAlign: 'center' },
  disabled: { backgroundColor: colors.border, borderColor: colors.border },
}))
