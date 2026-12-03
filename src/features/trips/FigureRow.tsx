import { View } from 'react-native'

import { Amount } from '@/components/Amount'
import { AppText } from '@/components/AppText'
import { createStyles, useTheme } from '@/theme/theme'
import { space, type TextVariant } from '@/theme/tokens'

export type Figure = {
  readonly key: string
  /** Nhãn nhỏ dưới số ("kiện", "Ngày chạy"). */
  readonly label: string
  /** Chuỗi đã định dạng theo ngôn ngữ. Số kèm đơn vị vẽ qua `Amount`: đơn vị nhỏ và nhạt hơn số. */
  readonly value: string
  /** Giá trị không phải số đo (ngày, giờ, "110 / 280"): vẽ nguyên chuỗi, không tách đơn vị. */
  readonly plain?: boolean
  /** Tên đọc thay cho "nhãn: giá trị" khi câu đó không đủ nghĩa. */
  readonly spoken?: string
  /** Phần bề ngang của ô so với các ô khác (mặc định 1): ô có chữ dài ("Lớp 1 · Cách cửa 360 cm") rộng hơn. */
  readonly grow?: number
  /** Giá trị dạng chữ được xuống hàng thay vì thu nhỏ trong một dòng. */
  readonly wrap?: boolean
}

/**
 * Hàng số liệu của một thẻ (hướng B, như thẻ chuyến "210 kiện │ 1.947,5 kg │ 36,6 km"): các ô chung một hàng kẻ mảnh trên dưới, ngăn nhau
 * bằng đường dọc 1 px — không ô nền màu. Số trên, nhãn dưới, cùng màu chữ: màu không nói số tốt hay xấu. Mỗi ô là một phần tử đọc
 * "nhãn: giá trị". Số dài trên máy hẹp tự thu nhỏ trong một dòng thay vì xuống hàng.
 */
export function FigureRow({ figures, variant = 'heading' }: { readonly figures: readonly Figure[]; readonly variant?: TextVariant }) {
  const { colors } = useTheme()
  const styles = useStyles()
  if (figures.length === 0) return null
  return (
    <View style={styles.row}>
      {figures.map((figure, index) => (
        <View
          key={figure.key}
          accessible
          accessibilityLabel={figure.spoken ?? `${figure.label}: ${figure.value}`}
          style={[styles.cell, { flex: figure.grow ?? 1 }, index === 0 ? styles.first : styles.divided, index === figures.length - 1 && styles.last]}>
          {figure.plain === true ? (
            <AppText
              variant={variant}
              numberOfLines={figure.wrap === true ? undefined : 1}
              adjustsFontSizeToFit={figure.wrap !== true}
              style={styles.tabular}>
              {figure.value}
            </AppText>
          ) : (
            <Amount value={figure.value} variant={variant} unitColor={colors.text3} fit />
          )}
          <AppText color={colors.text3} numberOfLines={2}>
            {figure.label}
          </AppText>
        </View>
      ))}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.lineSoft },
  cell: { flexBasis: 0, minWidth: 0, gap: 2, paddingVertical: space[3], paddingHorizontal: space[3] },
  // Ô đầu sát mép chữ của thẻ, ô cuối sát mép phải: số thẳng cột với tiêu đề phía trên
  first: { paddingLeft: 0 },
  last: { paddingRight: 0 },
  divided: { borderLeftWidth: 1, borderLeftColor: colors.lineSoft },
  tabular: { fontVariant: ['tabular-nums'] },
}))
