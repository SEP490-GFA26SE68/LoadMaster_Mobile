import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

/** Thẻ của một phần báo cáo: tiêu đề rồi nội dung. */
export function ReportCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </Card>
  )
}

/** Một dòng "nhãn — giá trị"; trình đọc màn hình đọc cả dòng (kèm ghi chú) như một câu. */
export function ReportRow({ label, value, note }: { label: string; value: string; note?: string }) {
  const { colors } = useTheme()
  const spoken = `${label}: ${value}`
  return (
    <View accessible accessibilityLabel={note === undefined ? spoken : `${spoken}. ${note}`} style={styles.rowBox}>
      <View style={styles.row}>
        <AppText color={colors.text3}>{label}</AppText>
        <AppText variant="label" style={styles.value}>
          {value}
        </AppText>
      </View>
      {note === undefined ? null : (
        <AppText variant="meta" color={colors.text3}>
          {note}
        </AppText>
      )}
    </View>
  )
}

/** Giờ kèm ngày đầy đủ của một mốc ("09:00 · 16/10/2026"): báo cáo đọc lại sau nhiều ngày. */
export function useReportMoment(): (iso: string) => string {
  const t = useT()
  const format = useFormat()
  return (iso) => t('tripReport.moment', { time: format.time(iso), date: format.date(iso) })
}

/** Khoảng thời gian theo phút: "4 giờ 30 phút", "2 giờ", "45 phút". */
export function useDuration(): (minutes: number) => string {
  const t = useT()
  const format = useFormat()
  return (total) => {
    const rounded = Math.round(total)
    const hours = Math.floor(rounded / 60)
    const minutes = rounded % 60
    if (hours === 0) return t('tripReport.duration.minutes', { minutes: format.integer(minutes) })
    if (minutes === 0) return t('tripReport.duration.hours', { hours: format.integer(hours) })
    return t('tripReport.duration.hoursMinutes', { hours: format.integer(hours), minutes: format.integer(minutes) })
  }
}

export const reportStyles = StyleSheet.create({
  list: { gap: space[4] },
  item: { gap: space[1] },
  rows: { gap: space[2] },
})

const styles = StyleSheet.create({
  rowBox: { gap: 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: space[3] },
  value: { flexShrink: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
})
