import { Moon, Smartphone, Sun, type LucideIcon } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useT } from '@/lib/i18n'
import { setThemePreference, THEME_PREFERENCES, useThemePreference, type ThemePreference } from '@/theme/preference'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

const ICONS: Readonly<Record<ThemePreference, LucideIcon>> = { light: Sun, dark: Moon, system: Smartphone }

/** Giao diện Sáng, Tối hay theo chế độ của máy; đổi là cả app đổi ngay. */
export function ThemeCard() {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const preference = useThemePreference()
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('settings.theme.title')}
      </AppText>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.theme.title')} style={styles.group}>
        {THEME_PREFERENCES.map((value) => {
          const selected = value === preference
          const Icon = ICONS[value]
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={t(`settings.theme.options.${value}`)}
              accessibilityState={{ checked: selected, selected }}
              onPress={() => void setThemePreference(value)}
              style={[styles.option, selected && styles.selected]}>
              <Icon size={20} strokeWidth={1.5} color={selected ? colors.primary : colors.text2} />
              <AppText variant="label" color={selected ? colors.primary : colors.text2}>
                {t(`settings.theme.options.${value}`)}
              </AppText>
            </Pressable>
          )
        })}
      </View>
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  option: {
    minHeight: TOUCH,
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  selected: { backgroundColor: colors.primaryBg, borderColor: colors.focus, borderWidth: 2 },
}))
