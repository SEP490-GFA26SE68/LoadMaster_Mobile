import { Text, type TextProps } from 'react-native'

import { useTheme } from '@/theme/theme'
import { type as scale, type TextVariant } from '@/theme/tokens'

export type AppTextProps = TextProps & {
  variant?: TextVariant
  /** Vắng là màu chữ chính của bảng màu đang dùng. */
  color?: string
}

/** Chữ của app: cỡ và độ đậm lấy từ thang chữ, không đặt `fontSize` rời trong component. */
export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  const { colors } = useTheme()
  return <Text {...rest} style={[scale[variant], { color: color ?? colors.text }, style]} />
}
