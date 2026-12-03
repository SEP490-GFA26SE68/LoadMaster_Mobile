import { View } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { Amount } from './Amount'
import { AppText } from './AppText'

/**
 * Vừa "22.795,5 kg" ở cỡ `title` (22, số Archivo khoảng 90 + đơn vị 20, cộng lề 12 mỗi bên). Ba ô không đủ chỗ trên điện thoại thì xuống
 * hàng thành 2 + 1, không thu nhỏ số.
 */
export const STAT_MIN_WIDTH = 144

/**
 * Một số liệu đặt trên dải trời: ô nền đặc (`skySolid`, không kính — đọc được ngoài nắng), nhãn nhạt ở trên, số lớn trắng ở dưới, đơn vị nhỏ
 * và nhạt. Màu không nói số tốt hay xấu.
 */
export function SkyStat({ label, value, testID }: { readonly label: string; readonly value: string; readonly testID?: string }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View testID={testID} style={styles.tile}>
      <AppText color={colors.skyText2} numberOfLines={2}>
        {label}
      </AppText>
      <Amount value={value} variant="title" color={colors.skyText} unitColor={colors.skyText2} fit />
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  tile: {
    flex: 1,
    minWidth: STAT_MIN_WIDTH,
    gap: 2,
    paddingVertical: space[3],
    paddingHorizontal: space[3],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.skyTileBorder,
    backgroundColor: colors.skySolid,
  },
}))
