import type { ReactNode } from 'react'
import { View } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { AppText } from './AppText'

/**
 * Một mục của thẻ chi tiết: nhãn trên, giá trị dưới — một phần tử đọc "nhãn: giá trị". `children` thay cách vẽ giá trị (chip, nhiều dòng);
 * `value` vẫn là chữ trình đọc màn hình đọc. `code`: mã và số đo — JetBrains Mono, chữ số cùng bề rộng.
 */
export function Fact({ label, value, code = false, children }: { label: string; value: string; code?: boolean; children?: ReactNode }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText color={colors.text3}>{label}</AppText>
      {children ?? (
        <AppText font={code ? 'mono' : undefined} style={code ? styles.code : undefined}>
          {value}
        </AppText>
      )}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  fact: { gap: space[1], paddingVertical: space[2], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  code: { fontVariant: ['tabular-nums'] },
}))
