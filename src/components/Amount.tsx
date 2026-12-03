import type { TextStyle } from 'react-native'

import { splitAffix } from '@/lib/split-affix'
import { createStyles } from '@/theme/theme'
import type { TextVariant } from '@/theme/tokens'

import { AppText } from './AppText'

/** Cỡ của ký hiệu / đơn vị theo cỡ số: nhỏ hơn rõ rệt để mắt đọc số trước (như `isAffixSubtle` của Razorpay Blade). */
const AFFIX_SIZE: Partial<Record<TextVariant, number>> = { figure: 22, display: 18, title: 16, heading: 14, label: 14, body: 14 }

type AmountProps = {
  /** Chuỗi đã định dạng theo ngôn ngữ (`format.currency`, `format.weight`…). */
  readonly value: string
  readonly variant?: TextVariant
  readonly color?: string
  /** Màu của ký hiệu / đơn vị; vắng là màu của số. */
  readonly unitColor?: string
  readonly style?: TextStyle
  /** Số dài trên máy hẹp tự thu nhỏ trong một dòng thay vì xuống hàng. */
  readonly fit?: boolean
  readonly testID?: string
}

/**
 * Một số kèm đơn vị: số đều cột (tabular) theo cỡ của `variant`, ký hiệu tiền hoặc đơn vị nhỏ và nhạt hơn — "13.088.000 ₫", "8.480 kg".
 * Vẫn là một khối chữ nên trình đọc màn hình đọc liền "13.088.000 ₫".
 */
export function Amount({ value, variant = 'figure', color, unitColor, style, fit = false, testID }: AmountProps) {
  const styles = useStyles()
  const { prefix, number, suffix } = splitAffix(value)
  const affix: TextStyle = { fontSize: AFFIX_SIZE[variant] ?? 14, fontWeight: '500', lineHeight: undefined }
  const affixColor = unitColor ?? color
  return (
    <AppText variant={variant} color={color} numberOfLines={fit ? 1 : undefined} adjustsFontSizeToFit={fit} style={[styles.number, style]} testID={testID}>
      {prefix === '' ? null : (
        <AppText color={affixColor} style={affix}>
          {`${prefix} `}
        </AppText>
      )}
      {number}
      {suffix === '' ? null : (
        <AppText color={affixColor} style={affix}>
          {` ${suffix}`}
        </AppText>
      )}
    </AppText>
  )
}

const useStyles = createStyles(() => ({
  number: { fontVariant: ['tabular-nums'] },
}))
