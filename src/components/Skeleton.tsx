import { useEffect, useState } from 'react'
import { Animated, Easing, View, type DimensionValue } from 'react-native'

import { useReduceMotion } from '@/lib/useReduceMotion'
import { createStyles } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { Card } from './Card'

export type SkeletonShape = 'list' | 'detail'

/** Nhịp mờ một chiều: nhẹ và chậm, không chớp. */
const PULSE_MS = 900
const DIM = 0.55

const LIST_LINES = [3, 3, 3, 3]
const DETAIL_LINES = [4, 3, 5]

/**
 * Khung xương của một màn đang tải: thẻ và dòng xám theo nhịp của màn danh sách hay màn chi tiết, không chữ, không số. Chỉ để nhìn —
 * `LoadingState` giữ tên cho trình đọc màn hình. Mờ nhẹ theo nhịp; máy bật giảm chuyển động thì đứng yên.
 */
export function Skeleton({ shape }: { shape: SkeletonShape }) {
  const styles = useStyles()
  const reduceMotion = useReduceMotion()
  const [opacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1)
      return
    }
    const step = (toValue: number) => Animated.timing(opacity, { toValue, duration: PULSE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true })
    const pulse = Animated.loop(Animated.sequence([step(DIM), step(1)]))
    pulse.start()
    return () => pulse.stop()
  }, [opacity, reduceMotion])

  const cards = shape === 'list' ? LIST_LINES : DETAIL_LINES
  return (
    <Animated.View testID={reduceMotion ? 'skeleton-still' : 'skeleton'} style={[styles.stack, { opacity }]}>
      {cards.map((lines, index) => (
        <SkeletonCard key={index} lines={lines} chip={shape === 'list' || index === 0} />
      ))}
    </Animated.View>
  )
}

const LINE_WIDTHS: readonly DimensionValue[] = ['82%', '64%', '73%', '55%', '68%']

function SkeletonCard({ lines, chip }: { lines: number; chip: boolean }) {
  const styles = useStyles()
  return (
    <Card>
      <View style={styles.head}>
        <View style={[styles.bar, styles.title]} />
        {chip ? <View style={[styles.bar, styles.chip]} /> : null}
      </View>
      {LINE_WIDTHS.slice(0, lines).map((width, line) => (
        <View key={line} style={[styles.bar, styles.line, { width }]} />
      ))}
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  stack: { gap: space[3] },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[4] },
  bar: { borderRadius: radius.sm, backgroundColor: colors.lineSoft },
  title: { width: '48%', height: 20 },
  chip: { width: 84, height: 26, borderRadius: radius.pill },
  line: { height: 14 },
}))
