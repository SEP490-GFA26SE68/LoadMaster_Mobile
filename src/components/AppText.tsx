import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native'

import { fontFamilyFor, useFontsLoaded, type FontRole } from '@/theme/fonts'
import { useTheme } from '@/theme/theme'
import { type as scale, type TextVariant } from '@/theme/tokens'

export type AppTextProps = TextProps & {
  variant?: TextVariant
  /** Vắng là màu chữ chính của bảng màu đang dùng. */
  color?: string
  /** Họ font: vắng thì theo `variant` — tiêu đề và số lớn (`figure`, `display`, `title`, `heading`) là Archivo, còn lại Be Vietnam Pro. Mã dùng `mono`. */
  font?: FontRole
}

const VARIANT_FONT: Readonly<Record<TextVariant, FontRole>> = {
  figure: 'display',
  display: 'display',
  title: 'display',
  heading: 'display',
  body: 'text',
  label: 'text',
  meta: 'text',
}

/**
 * Chữ của app: cỡ và độ đậm lấy từ thang chữ, không đặt `fontSize` rời trong component. Độ đậm cuối cùng (sau khi gộp `style` của nơi
 * gọi) chọn file font (`@/theme/fonts`); đã gán họ font riêng thì `fontWeight` về `normal` để iOS, Android, web không tự làm đậm giả.
 * `style` có `fontFamily` riêng thì giữ nguyên. Font chưa nạp xong thì chữ dùng font hệ thống và đổi khi font về.
 */
export function AppText({ variant = 'body', color, font, style, ...rest }: AppTextProps) {
  const { colors } = useTheme()
  const fontsLoaded = useFontsLoaded()
  const base = [scale[variant], { color: color ?? colors.text }, style]
  const flat: TextStyle | undefined = fontsLoaded ? StyleSheet.flatten(base) : undefined
  const family =
    flat !== undefined && flat.fontFamily === undefined ? fontFamilyFor(font ?? VARIANT_FONT[variant], flat.fontWeight) : undefined
  return <Text {...rest} style={family === undefined ? base : [base, { fontFamily: family, fontWeight: 'normal' }]} />
}
