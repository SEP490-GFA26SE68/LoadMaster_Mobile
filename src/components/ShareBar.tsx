import { View } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { radius } from '@/theme/tokens'

/** Phần lớn nhất được tô màu riêng; quá số này thì các phần sau dùng chung màu cuối (xám "khác"), không sinh màu mới. */
const MAX_DISTINCT = 3

/**
 * Màu của từng phần theo thứ tự (`share1` → `share4`), chỉ cho phần dương. Phần 0 hay âm nhận `undefined` (không có trên thanh, dòng của nó
 * không có ô màu). Dùng chung cho thanh và các dòng chú thích để màu khớp nhau.
 */
export function useShareColors(values: readonly (number | undefined)[]): readonly (string | undefined)[] {
  const { colors } = useTheme()
  const palette = [colors.share1, colors.share2, colors.share3, colors.share4]
  return shareSlots(values).map((slot) => (slot === undefined ? undefined : palette[Math.min(slot, MAX_DISTINCT)]))
}

/** Thứ tự của từng phần dương trong các phần dương (0, 1, 2…); phần 0 hay âm là `undefined`. */
export function shareSlots(values: readonly (number | undefined)[]): readonly (number | undefined)[] {
  return values.map((value, index) => (value === undefined || value <= 0 ? undefined : values.slice(0, index).filter((v) => v !== undefined && v > 0).length))
}

type ShareBarProps = {
  /** Các phần theo đúng thứ tự của dòng chú thích; phần không có màu (0, âm) bị bỏ. */
  readonly parts: readonly { readonly value: number | undefined; readonly color: string | undefined }[]
}

/**
 * Thanh tỷ trọng: mỗi phần một đoạn dài theo giá trị, cách nhau 2 px nền thẻ. Chỉ là hình — tên và số nằm ở các dòng chú thích bên dưới
 * (luôn có), nên thanh ẩn với trình đọc màn hình. Dưới hai phần thì không vẽ: một phần chiếm cả thanh không nói thêm điều gì.
 */
export function ShareBar({ parts }: ShareBarProps) {
  const styles = useStyles()
  const shown = parts.filter((part): part is { value: number; color: string } => part.value !== undefined && part.value > 0 && part.color !== undefined)
  if (shown.length < 2) return null
  return (
    <View testID="share-bar" style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Tách `value` ra trước: `x.value` trong style nội tuyến bị plugin của Reanimated hiểu là giá trị chia sẻ */}
      {shown.map(({ value: grow, color }, index) => (
        <View key={index} style={[styles.part, { flexGrow: grow, backgroundColor: color }]} />
      ))}
    </View>
  )
}

/** Ô màu đầu dòng chú thích của thanh tỷ trọng. */
export function ShareSwatch({ color }: { readonly color: string }) {
  const styles = useStyles()
  return <View style={[styles.swatch, { backgroundColor: color }]} />
}

const useStyles = createStyles(() => ({
  bar: { flexDirection: 'row', gap: 2, height: 12 },
  part: { flexBasis: 0, borderRadius: radius.sm - 2 },
  swatch: { width: 12, height: 12, borderRadius: 3, marginTop: 6 },
}))
