import { AppText, type AppTextProps } from '@/components/AppText'

/** Dấu thay chỗ mã khi dịch câu: không bao giờ có trong câu của từ điển hay trong mã. */
export const CODE_MARK = '\u0001'

type CodeSentenceProps = Omit<AppTextProps, 'children' | 'font'> & {
  /** Câu đã dịch với tham số mã là `CODE_MARK` — `t('driver.tripSummary.heading', { tripId: CODE_MARK })`. */
  readonly sentence: string
  readonly code: string
}

/**
 * Một câu có mã ở giữa ("Đã giao xong chuyến TRIP-002"): chữ thường theo `variant`, riêng mã viết JetBrains Mono, cùng cỡ và màu. Vẫn là một
 * khối chữ nên tên truy cập (kể cả `accessibilityRole="header"`) là cả câu.
 */
export function CodeSentence({ sentence, code, variant, color, ...rest }: CodeSentenceProps) {
  const parts = sentence.split(CODE_MARK)
  if (parts.length !== 2) {
    return (
      <AppText variant={variant} color={color} {...rest}>
        {parts.join(code)}
      </AppText>
    )
  }
  const [before, after] = parts
  return (
    <AppText variant={variant} color={color} {...rest}>
      {before}
      <AppText variant={variant} color={color} font="mono">
        {code}
      </AppText>
      {after}
    </AppText>
  )
}
