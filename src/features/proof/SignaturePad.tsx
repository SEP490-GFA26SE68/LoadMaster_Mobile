import { Eraser } from 'lucide-react-native'
import { useRef, useState } from 'react'
import { View, type GestureResponderEvent } from 'react-native'
import Svg, { Polyline } from 'react-native-svg'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { Point, Stroke } from './signature-png'

/** Cao / rộng của ô ký. Nét giữ theo tỉ lệ bề rộng (x từ 0 tới 1) nên xoay màn hay đổi cỡ ô thì chữ ký vẫn vậy. */
export const PAD_RATIO = 0.45

const PEN_WIDTH = 0.009

type SignaturePadProps = {
  readonly strokes: readonly Stroke[]
  readonly onChange: (strokes: readonly Stroke[]) => void
  /** Ngón tay đang vẽ: tờ chứa ô ký tạm không cuộn. */
  readonly onDrawing: (drawing: boolean) => void
  readonly disabled?: boolean
}

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max)

/** SVG không vẽ nét chỉ có một điểm: lặp điểm đó để chấm hiện ra. */
const pointsOf = (stroke: Stroke) => (stroke.length === 1 ? [...stroke, ...stroke] : stroke).map(({ x, y }) => `${x},${y}`).join(' ')

/** Ô ký bằng ngón tay. Giữ trọn cử chỉ từ lúc đặt ngón nên tờ bên ngoài không cuộn theo nét ký. */
export function SignaturePad({ strokes, onChange, onDrawing, disabled = false }: SignaturePadProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [width, setWidth] = useState(1)
  const [current, setCurrent] = useState<Stroke>([])
  const drawn = useRef<Stroke>([])

  const pointOf = ({ nativeEvent }: GestureResponderEvent): Point => ({
    x: clamp(nativeEvent.locationX / width, 1),
    y: clamp(nativeEvent.locationY / width, PAD_RATIO),
  })
  const draw = (stroke: Stroke) => {
    drawn.current = stroke
    setCurrent(stroke)
  }
  const finish = () => {
    onDrawing(false)
    if (drawn.current.length > 0) onChange([...strokes, drawn.current])
    draw([])
  }

  const shown = current.length === 0 ? strokes : [...strokes, current]
  const signed = shown.length > 0
  return (
    <View style={styles.group}>
      <View style={styles.head}>
        <AppText variant="label" color={colors.text2}>
          {t('proof.signature.title')}
        </AppText>
        <AppText color={colors.text2}>{t(signed ? 'proof.signature.signed' : 'proof.signature.unsigned')}</AppText>
      </View>
      <View
        accessible
        accessibilityLabel={t('proof.signature.pad')}
        accessibilityHint={t('proof.signature.hint')}
        accessibilityValue={{ text: t(signed ? 'proof.signature.signed' : 'proof.signature.unsigned') }}
        style={styles.pad}
        onLayout={({ nativeEvent }) => setWidth(Math.max(nativeEvent.layout.width, 1))}
        onStartShouldSetResponder={() => !disabled}
        onMoveShouldSetResponder={() => !disabled}
        onResponderTerminationRequest={() => false}
        // Trả `true`: khung cuộn native của tờ cũng không giành lại ngón tay
        onResponderGrant={(event) => {
          onDrawing(true)
          draw([pointOf(event)])
          return true
        }}
        onResponderMove={(event) => draw([...drawn.current, pointOf(event)])}
        onResponderRelease={finish}
        onResponderTerminate={finish}>
        <View style={styles.baseline} pointerEvents="none" />
        {signed ? null : (
          <View style={styles.hint} pointerEvents="none">
            <AppText color={colors.text3}>{t('proof.signature.hint')}</AppText>
          </View>
        )}
        <Svg style={styles.ink} viewBox={`0 0 1 ${PAD_RATIO}`} pointerEvents="none">
          {shown.map((stroke, index) => (
            <Polyline key={index} points={pointsOf(stroke)} fill="none" stroke={colors.text} strokeWidth={PEN_WIDTH} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </Svg>
      </View>
      {/* Luôn giữ chỗ: hiện ra sau nét đầu thì ô ký nhảy lên giữa lúc đang ký */}
      <Button variant="secondary" icon={Eraser} disabled={disabled || strokes.length === 0} onPress={() => onChange([])}>
        {t('proof.signature.again')}
      </Button>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  group: { gap: space[2] },
  head: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space[2] },
  pad: { width: '100%', aspectRatio: 1 / PAD_RATIO, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.lineStrong, backgroundColor: colors.bg, overflow: 'hidden' },
  baseline: { position: 'absolute', left: '8%', right: '8%', bottom: '24%', height: 1, backgroundColor: colors.border },
  hint: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  ink: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
}))
