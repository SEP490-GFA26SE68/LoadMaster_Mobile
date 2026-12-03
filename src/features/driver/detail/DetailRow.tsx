import type { ReactNode } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

type DetailRowProps = {
  readonly label: string
  /** Giá trị dạng chữ; `children` thay cách vẽ (kèm chip). */
  readonly value?: string
  /** Mã, biển số: JetBrains Mono. */
  readonly code?: boolean
  /** Kẻ đường mảnh phía trên (mọi dòng trừ dòng đầu của nhóm). */
  readonly divided?: boolean
  readonly children?: ReactNode
}

/** Một dòng "nhãn …… giá trị" của thẻ Chi tiết chuyến: nhãn nhạt bên trái, giá trị bên phải; các dòng ngăn bằng đường mảnh, không khung. */
export function DetailRow({ label, value, code = false, divided = false, children }: DetailRowProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={[styles.row, divided && styles.divided]}>
      <AppText color={colors.text3} style={styles.label}>
        {label}
      </AppText>
      {children ?? (
        <AppText variant="label" font={code ? 'mono' : undefined} style={styles.value}>
          {value}
        </AppText>
      )}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space[3], rowGap: space[1], paddingVertical: space[2] },
  divided: { borderTopWidth: 1, borderTopColor: colors.lineSoft },
  label: { flexShrink: 1 },
  value: { flexShrink: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
}))
