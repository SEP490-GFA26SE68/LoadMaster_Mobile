import { Truck } from 'lucide-react-native'
import { View } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { space, type TextVariant } from '@/theme/tokens'

import { AppText } from './AppText'

/**
 * Tên xe dạng "Tên · biển số" (như `splitVehicleName` của web): phần sau dấu " · " cuối cùng là biển số. Tên không theo dạng đó thì cả chuỗi
 * là tên, không có biển số.
 */
export function vehicleParts(name: string): { readonly model: string; readonly plate: string | null } {
  const at = name.lastIndexOf(' · ')
  if (at <= 0 || at + 3 >= name.length) return { model: name, plate: null }
  return { model: name.slice(0, at), plate: name.slice(at + 3) }
}

/**
 * Một dòng xe của thẻ chuyến: icon xe nhỏ (không ô màu), tên xe rồi biển số JetBrains Mono — "Isuzu NQR 550 · 51C-284.19", cùng thứ tự với
 * chuỗi gốc. Dòng dài thì xuống hàng. `muted`: câu thay cho xe ("Chưa gán xe") vẽ nhạt, không mono.
 */
export function VehicleLine({ name, muted = false }: { readonly name: string; readonly muted?: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const { model, plate } = muted ? { model: name, plate: null } : vehicleParts(name)
  return (
    <View style={styles.line}>
      <Truck color={colors.text3} size={16} strokeWidth={1.75} style={styles.icon} />
      <AppText color={muted ? colors.text3 : colors.text2} style={styles.text}>
        {plate === null ? model : `${model} · `}
        {plate === null ? null : (
          <AppText font="mono" color={colors.text} style={styles.plate}>
            {plate}
          </AppText>
        )}
      </AppText>
    </View>
  )
}

/**
 * Tên xe "Tên · biển số" viết liền trong một dòng chữ (giá trị của thẻ thông tin): tên theo chữ thường, biển số JetBrains Mono. Tên không theo
 * dạng đó thì cả chuỗi là chữ thường — không có gì là mã.
 */
export function VehicleNameText({ name, variant, color }: { readonly name: string; readonly variant?: TextVariant; readonly color?: string }) {
  const styles = useStyles()
  const { model, plate } = vehicleParts(name)
  return (
    <AppText variant={variant} color={color}>
      {plate === null ? model : `${model} · `}
      {plate === null ? null : (
        <AppText variant={variant} color={color} font="mono" style={styles.plate}>
          {plate}
        </AppText>
      )}
    </AppText>
  )
}

const useStyles = createStyles(() => ({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 4 },
  text: { flex: 1, minWidth: 0 },
  plate: { fontVariant: ['tabular-nums'] },
}))
