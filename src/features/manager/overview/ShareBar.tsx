import { View } from 'react-native'

import { createStyles } from '@/theme/theme'

/** Thanh tỷ lệ một màu cạnh một con số đã viết ra: chỉ để nhìn, trình đọc màn hình đọc số. */
export function ShareBar({ percent, testID }: { percent: number; testID?: string }) {
  const styles = useStyles()
  return (
    <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View testID={testID} style={[styles.bar, { width: `${percent}%` }]} />
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  track: { width: '100%', height: 8, backgroundColor: colors.lineSoft, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  bar: { height: 8, backgroundColor: colors.primary, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
}))
