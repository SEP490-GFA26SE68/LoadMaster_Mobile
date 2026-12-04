import { Pressable, StyleSheet, Switch, View } from 'react-native'

import { useTheme } from '@/theme/theme'
import { space, TOUCH } from '@/theme/tokens'

import { AppText } from './AppText'

type SwitchRowProps = {
  label: string
  value: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
}

/** Một dòng bật / tắt: cả dòng cao 56 là công tắc, nhãn bên trái. Công tắc hình chỉ để nhìn, trình đọc màn hình đọc đúng một mục. */
export function SwitchRow({ label, value, onChange, disabled = false }: SwitchRowProps) {
  const { colors } = useTheme()
  const toggle = () => onChange(!value)
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={toggle}
      style={styles.row}>
      <AppText style={styles.label}>{label}</AppText>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch
          value={value}
          disabled={disabled}
          onValueChange={toggle}
          trackColor={{ false: colors.switchOff, true: colors.switchOn }}
          thumbColor={colors.switchThumb}
          ios_backgroundColor={colors.switchOff}
        />
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  label: { flex: 1 },
})
