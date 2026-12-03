import { useId } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg'

import { useTheme } from '@/theme/theme'

/** Bước của lưới chấm (như web `--sky-dots`, 14 px trên điện thoại). */
const DOT_STEP = 14

/** Id của `<Defs>` theo từng lần vẽ: hai dải trời trên cùng một trang web không được trùng id. `useId` có dấu `:`, `url(#…)` không nhận. */
function useSvgId(name: string): string {
  return `${name}${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
}

/**
 * Nền của dải trời (đầu màn): gradient dọc `sky → skyEnd`, hai vệt sáng cyan ở mép trên (như web `--sky`) và lưới chấm như sàn kho, mờ dần
 * về đáy. Nằm sau nội dung (`absoluteFill`), không nhận chạm, ẩn với trình đọc màn hình. Đáy luôn là `skyEnd` để phần tổng trên dải trời
 * (`SkyBand`) nối liền bên dưới.
 */
export function SkyBackdrop() {
  const { colors } = useTheme()
  const base = useSvgId('skyBase')
  const glowA = useSvgId('skyGlowA')
  const glowB = useSvgId('skyGlowB')
  const dots = useSvgId('skyDots')
  const fade = useSvgId('skyFade')
  return (
    // Thuộc tính trợ năng đặt trên View bọc ngoài: `Svg` trên web là thẻ <svg> thật, không nhận các prop đó
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id={base} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.sky} />
          <Stop offset="1" stopColor={colors.skyEnd} />
        </LinearGradient>
        <RadialGradient id={glowA} cx="0.08" cy="-0.35" rx="0.9" ry="1.1" fx="0.08" fy="-0.35">
          <Stop offset="0" stopColor={colors.skyGlow} />
          <Stop offset="0.62" stopColor={colors.skyGlow} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id={glowB} cx="0.96" cy="-0.25" rx="0.75" ry="1" fx="0.96" fy="-0.25">
          <Stop offset="0" stopColor={colors.skyGlow2} />
          <Stop offset="0.6" stopColor={colors.skyGlow2} stopOpacity="0" />
        </RadialGradient>
        <Pattern id={dots} width={DOT_STEP} height={DOT_STEP} patternUnits="userSpaceOnUse">
          <Circle cx={1} cy={1} r={1} fill={colors.skyDot} />
        </Pattern>
        <LinearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.35" stopColor={colors.skyEnd} stopOpacity="0" />
          <Stop offset="1" stopColor={colors.skyEnd} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${base})`} />
      <Rect width="100%" height="100%" fill={`url(#${glowA})`} />
      <Rect width="100%" height="100%" fill={`url(#${glowB})`} />
      <Rect width="100%" height="100%" fill={`url(#${dots})`} />
      <Rect width="100%" height="100%" fill={`url(#${fade})`} />
    </Svg>
    </View>
  )
}
