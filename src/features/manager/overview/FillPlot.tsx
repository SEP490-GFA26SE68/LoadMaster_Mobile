import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { calendarDate } from '@/lib/calendar-date'
import { useFormat, useT } from '@/lib/i18n'
import { useReduceMotion } from '@/lib/useReduceMotion'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DashboardSummary } from '../dashboard-summary'
import { barWidth, columnAt, columnWidth, labelStep } from './fill-chart'

const PLOT_HEIGHT = 160
const AXIS_WIDTH = 48
const LABEL_HEIGHT = 24
const TICKS = [100, 50, 0] as const

type FillPlotProps = {
  days: DashboardSummary['fillByDay']
  selected: number
  onSelect: (index: number | null) => void
}

/**
 * Hình của biểu đồ lấp đầy: một cột mỗi ngày, trục 0–100 %, ngày đang chọn có dải nền. Cả vùng hình là một chỗ chạm — cột hẹp hơn ngón
 * tay —, chạm đâu chọn ngày có số gần nhất. Kỳ dài hơn bề rộng thẻ thì cuộn ngang. Ẩn với trình đọc màn hình: số đọc ở dưới hình.
 */
export function FillPlot({ days, selected, onSelect }: FillPlotProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  const reduceMotion = useReduceMotion()
  const scroll = useRef<ScrollView>(null)
  const [width, setWidth] = useState(0)
  const column = columnWidth(width, days.length)
  const step = labelStep(column)
  const total = column * days.length
  const centre = Math.max(0, (selected + 0.5) * column - width / 2)

  // Ngày đang chọn luôn nằm trong khung nhìn của biểu đồ cuộn ngang
  useEffect(() => {
    if (width > 0 && total > width) scroll.current?.scrollTo({ x: centre, animated: !reduceMotion })
  }, [centre, reduceMotion, total, width])

  return (
    <View style={styles.chart} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.axis}>
        {TICKS.map((tick) => (
          <AppText key={tick} variant="meta" color={colors.text3} style={[styles.tick, { bottom: LABEL_HEIGHT + (tick / 100) * PLOT_HEIGHT - 10 }]}>
            {t('manager.charts.percentTick', { value: format.integer(tick) })}
          </AppText>
        ))}
      </View>
      <View testID="fill-plot-frame" style={styles.frame} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {TICKS.map((tick) => (
          <View key={tick} style={[styles.grid, { bottom: LABEL_HEIGHT + (tick / 100) * PLOT_HEIGHT }]} />
        ))}
        <ScrollView ref={scroll} horizontal scrollEnabled={total > width} showsHorizontalScrollIndicator={false}>
          <Pressable testID="fill-plot" style={{ width: total }} onPress={(event) => onSelect(columnAt(days, event.nativeEvent.locationX, column))}>
            <View pointerEvents="none" style={styles.columns}>
              {days.map(({ date, averagePercent }, index) => (
                <View key={date} style={[styles.column, { width: column }, index === selected && styles.selected]}>
                  {averagePercent === null ? null : (
                    <View style={[styles.bar, { width: barWidth(column), height: (Math.min(100, Math.max(0, averagePercent)) / 100) * PLOT_HEIGHT }]} />
                  )}
                </View>
              ))}
            </View>
            <View pointerEvents="none" style={styles.labels}>
              {days.map(({ date }, index) =>
                index % step === 0 ? (
                  <AppText key={date} variant="meta" color={colors.text3} numberOfLines={1} style={[styles.label, { left: index * column, width: step * column }]}>
                    {format.dayMonth(calendarDate(date))}
                  </AppText>
                ) : null,
              )}
            </View>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  chart: { flexDirection: 'row', paddingTop: space[2] },
  axis: { width: AXIS_WIDTH, height: PLOT_HEIGHT + LABEL_HEIGHT },
  tick: { position: 'absolute', right: space[2], lineHeight: 20, fontVariant: ['tabular-nums'] },
  frame: { flex: 1, height: PLOT_HEIGHT + LABEL_HEIGHT },
  grid: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.lineSoft },
  columns: { flexDirection: 'row', height: PLOT_HEIGHT },
  column: { height: PLOT_HEIGHT, alignItems: 'center', justifyContent: 'flex-end' },
  selected: { backgroundColor: colors.primaryBg },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.primary },
  labels: { height: LABEL_HEIGHT },
  label: { position: 'absolute', top: 4, lineHeight: 20, fontVariant: ['tabular-nums'] },
}))
