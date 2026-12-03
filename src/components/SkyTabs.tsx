import { Check } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

import { AppText } from './AppText'

type SkyTabsProps<T extends string> = {
  /** Tên của nhóm tab cho trình đọc màn hình. */
  readonly label: string
  readonly options: readonly { readonly value: T; readonly label: string }[]
  readonly selected: T
  readonly onPress: (value: T) => void
}

/**
 * Nhóm tab chọn một trên dải trời (nhóm lương Tài xế / Điều phối / Kho): rãnh nền đặc \`skySolid\`, tab đang chọn nền \`skySelected\` kèm
 * dấu tích và chữ đậm — không chỉ khác màu. Mỗi tab cao 56. Không kính.
 */
export function SkyTabs<T extends string>({ label, options, selected, onPress }: SkyTabsProps<T>) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={styles.track}>
      {options.map((option) => {
        const on = option.value === selected
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={option.label}
            onPress={() => onPress(option.value)}
            style={({ pressed }) => [styles.tab, on ? styles.tabOn : pressed && styles.tabPressed]}>
            {on ? <Check color={colors.skyText} size={18} strokeWidth={2} /> : null}
            <AppText variant="label" color={on ? colors.skyText : colors.skyText2} numberOfLines={1}>
              {option.label}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  track: {
    flexDirection: 'row',
    gap: space[1],
    padding: space[1],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.skyTileBorder,
    backgroundColor: colors.skySolid,
  },
  tab: {
    flex: 1,
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    paddingHorizontal: space[2],
    borderRadius: radius.md,
  },
  tabOn: {
    backgroundColor: colors.skySelected,
  },
  tabPressed: {
    backgroundColor: colors.skySolidPressed,
  },
}))
