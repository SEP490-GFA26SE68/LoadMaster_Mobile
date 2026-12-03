import { Check } from 'lucide-react-native'
import { Pressable, ScrollView, View } from 'react-native'

import { createStyles, useTheme } from '@/theme/theme'
import { radius, space, TOUCH } from '@/theme/tokens'

import { AppText } from './AppText'

export type FilterChip<T extends string> = {
  readonly value: T
  readonly label: string
  /** Số đếm cạnh nhãn (số chuyến của tab); vắng thì không có số. */
  readonly count?: number
  /** Số "cần bạn xử lý" vẽ nền hổ phách (như `TabCount tone="warn"` của web); chữ của số vẫn nói đủ, không chỉ dựa vào màu. */
  readonly warnCount?: number
  /** Câu đọc thay cho số hổ phách ("2 cần bạn xử lý"); vắng thì trình đọc màn hình chỉ nghe con số. */
  readonly warnLabel?: string
}

type FilterChipsProps<T extends string> = {
  /** Tên của cả hàng cho trình đọc màn hình ("Trạng thái chuyến", "Bộ lọc"). */
  label: string
  chips: readonly FilterChip<T>[]
  /**
   * Một giá trị: hàng tab chọn một (tab trạng thái) — ô là `tab`, ô đang chọn `selected`. Mảng: các công tắc lọc bật tắt độc lập — ô là
   * `checkbox`, ô đang bật `checked`.
   */
  selected: T | readonly T[]
  onPress: (value: T) => void
  /** Số theo ngôn ngữ đang chọn (`format.integer`). */
  formatCount: (count: number) => string
  /** Hàng đặt trên dải trời (luôn tối): ô chưa chọn nền đặc `skySolid`, ô đang chọn nền sáng — không kính. */
  onSky?: boolean
}

/**
 * Hàng chip lọc cuộn ngang (thay hàng tab và công tắc lọc của web trên điện thoại), theo V2.3: mỗi ô cao tối thiểu 56, dạng viên thuốc.
 * Ô chưa chọn nền thẻ, viền mảnh, chữ phụ; ô đang chọn đảo màu — nền mực đậm, chữ sáng — **và** có dấu kiểm, nên không chỉ dựa vào màu.
 * Không nền pastel; chỉ số "cần bạn xử lý" có nền hổ phách. Số đếm viết theo ngôn ngữ đang chọn, đọc cùng nhãn. `onSky`: cùng hàng đặt
 * trên dải trời (như nhóm tab của mockup), ô chưa chọn nền đặc tối, ô đang chọn nền sáng.
 */
export function FilterChips<T extends string>({ label, chips, selected, onPress, formatCount, onSky = false }: FilterChipsProps<T>) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const single = !Array.isArray(selected)
  const isOn = (value: T) => (Array.isArray(selected) ? selected.includes(value) : selected === value)
  // Chữ của ô: đang chọn là màu đảo của nền, chưa chọn là chữ phụ (trên dải trời: chữ sáng)
  const ink = (on: boolean) => (onSky ? (on ? colors.sky : colors.skyText) : on ? colors.bg : colors.text2)
  const countInk = (on: boolean) => (onSky ? (on ? colors.sky : colors.skyText2) : on ? colors.bg : colors.text3)
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole={single ? 'tablist' : undefined}
      accessibilityLabel={label}
      contentContainerStyle={styles.row}>
      {chips.map((chip) => {
        const on = isOn(chip.value)
        const counts = [
          ...(chip.count === undefined ? [] : [formatCount(chip.count)]),
          ...(chip.warnCount === undefined ? [] : [chip.warnLabel ?? formatCount(chip.warnCount)]),
        ]
        return (
          <Pressable
            key={chip.value}
            accessibilityRole={single ? 'tab' : 'checkbox'}
            accessibilityState={single ? { selected: on } : { checked: on }}
            accessibilityLabel={counts.length === 0 ? chip.label : `${chip.label} ${counts.join(' ')}`}
            onPress={() => onPress(chip.value)}
            style={({ pressed }) => [
              styles.chip,
              onSky && styles.sky,
              on && (onSky ? styles.skyOn : styles.on),
              pressed && !on && (onSky ? styles.skyPressed : styles.pressed),
            ]}>
            {on ? <Check color={ink(true)} size={16} strokeWidth={2} /> : null}
            <AppText variant="label" color={ink(on)}>
              {chip.label}
            </AppText>
            {chip.count === undefined ? null : (
              <AppText variant="meta" color={countInk(on)} style={styles.count}>
                {formatCount(chip.count)}
              </AppText>
            )}
            {chip.warnCount === undefined ? null : (
              <View style={styles.warn}>
                <AppText variant="meta" color={badgeTones.warning.fg} style={styles.count}>
                  {formatCount(chip.warnCount)}
                </AppText>
              </View>
            )}
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

const useStyles = createStyles(({ colors, badgeTones }) => ({
  row: { gap: space[2], paddingVertical: space[1] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    minHeight: TOUCH,
    paddingHorizontal: space[4],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  on: { borderColor: colors.text, backgroundColor: colors.text },
  pressed: { backgroundColor: colors.surface, borderColor: colors.lineStrong },
  sky: { borderColor: colors.skyTileBorder, backgroundColor: colors.skySolid },
  skyOn: { borderColor: colors.skyText, backgroundColor: colors.skyText },
  skyPressed: { backgroundColor: colors.skySolidPressed },
  count: { fontVariant: ['tabular-nums'] },
  warn: { paddingHorizontal: space[2], borderRadius: radius.pill, backgroundColor: badgeTones.warning.bg },
}))
