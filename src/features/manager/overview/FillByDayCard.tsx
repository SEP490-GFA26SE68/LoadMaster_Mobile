import { ChevronLeft, ChevronRight, Table2 } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { MockResultTag } from '@/components/Chip'
import { IconButton } from '@/components/IconButton'
import { Sheet } from '@/components/Sheet'
import { calendarDate } from '@/lib/calendar-date'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DashboardSummary } from '../dashboard-summary'
import { lastFilled, nextFilled } from './fill-chart'
import { FillPlot } from './FillPlot'

type FillByDayCardProps = {
  days: DashboardSummary['fillByDay']
  /** Tỷ lệ lấy từ kết quả tối ưu mock. */
  mock: boolean
}

/**
 * "Lấp đầy theo ngày" (biểu đồ cột của web): ngày không có bản duyệt để trống, không điền 0. Hình chỉ để nhìn; số của ngày đang chọn đọc
 * ở dòng dưới hình — chạm vào hình, hoặc hai nút lùi / tiến giữa các ngày có số — và bảng số đủ mọi ngày nằm trong một tờ.
 */
export function FillByDayCard({ days, mock }: FillByDayCardProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [date, setDate] = useState<string | null>(null)
  const [table, setTable] = useState(false)
  // Kỳ đổi thì ngày đã chọn có thể không còn: về ngày cuối có số của kỳ mới
  const chosen = days.findIndex((day) => day.date === date && day.averagePercent !== null)
  const index = chosen >= 0 ? chosen : lastFilled(days)
  const title = t('manager.charts.fill.title')
  const select = (next: number | null) => {
    if (next !== null) setDate(days[next]?.date ?? null)
  }

  return (
    <Card>
      <View style={styles.head}>
        <AppText variant="heading" accessibilityRole="header">
          {title}
        </AppText>
        {mock && index !== null ? <MockResultTag /> : null}
      </View>
      {index === null ? (
        <AppText color={colors.text2}>{t('manager.charts.fill.empty')}</AppText>
      ) : (
        <>
          <AppText color={colors.text3}>{t('manager.charts.fill.note')}</AppText>
          <FillPlot days={days} selected={index} onSelect={select} />
          <View style={styles.readout}>
            <IconButton icon={ChevronLeft} label={t('overview.fillChart.previous')} disabled={nextFilled(days, index, -1) === null} onPress={() => select(nextFilled(days, index, -1))} />
            <Readout day={days[index]} />
            <IconButton icon={ChevronRight} label={t('overview.fillChart.next')} disabled={nextFilled(days, index, 1) === null} onPress={() => select(nextFilled(days, index, 1))} />
          </View>
          <Button variant="secondary" icon={Table2} onPress={() => setTable(true)}>
            {t('overview.fillChart.table')}
          </Button>
          <Sheet
            open={table}
            onClose={() => setTable(false)}
            title={t('manager.charts.tableCaption', { title })}
            footer={
              <Button variant="secondary" style={styles.flex} onPress={() => setTable(false)}>
                {t('common.close')}
              </Button>
            }>
            <FillTable days={days} />
          </Sheet>
        </>
      )}
    </Card>
  )
}

/** Số của ngày đang chọn; đổi ngày thì trình đọc màn hình đọc số mới. */
function Readout({ day }: { day: FillByDayCardProps['days'][number] | undefined }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  if (day === undefined || day.averagePercent === null) return null
  return (
    <View style={styles.reading} accessible accessibilityLiveRegion="polite">
      <AppText color={colors.text2} style={styles.number}>
        {format.date(calendarDate(day.date))}
      </AppText>
      <AppText variant="label" style={styles.number}>
        {t('overview.fillChart.reading', { percent: format.percent(day.averagePercent), trips: t('manager.charts.status.total', { count: day.planCount }) })}
      </AppText>
    </View>
  )
}

function FillTable({ days }: Pick<FillByDayCardProps, 'days'>) {
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  return days.map(({ date, averagePercent, planCount }) => {
    if (averagePercent === null) return null
    const facts = { day: format.date(calendarDate(date)), percent: format.percent(averagePercent), trips: t('manager.charts.status.total', { count: planCount }) }
    return (
      <View key={date} accessible accessibilityLabel={t('overview.fillChart.rowA11y', facts)} style={styles.row}>
        <AppText style={styles.number}>{facts.day}</AppText>
        <AppText variant="label" style={styles.number}>
          {t('overview.fillChart.reading', facts)}
        </AppText>
      </View>
    )
  })
}

const useStyles = createStyles(({ colors }) => ({
  flex: { flex: 1 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  readout: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  reading: { flex: 1, alignItems: 'center' },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: space[3],
    paddingTop: space[3],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  number: { fontVariant: ['tabular-nums'] },
}))
