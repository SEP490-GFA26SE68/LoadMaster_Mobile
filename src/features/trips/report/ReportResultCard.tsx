import { View } from 'react-native'

import { useFormat, useT } from '@/lib/i18n'

import { ReportCard, ReportRow, reportStyles, useDuration } from './report-ui'
import type { TripReport } from './trip-report-model'

/** Kết quả của chuyến: điểm đã xong, kiện đã giao, sự cố, thời gian xếp và giao. Chuyến không ghi giờ rời kho thì không có thời gian giao. */
export function ReportResultCard({ report }: { report: TripReport }) {
  const t = useT()
  const format = useFormat()
  const duration = useDuration()
  const { packages, stops, deliveryMinutes } = report
  const done = stops.filter((stop) => stop.completed).length
  const issues = stops.reduce((sum, stop) => sum + stop.issues, 0)
  const ratio = (part: number, whole: number) => `${format.integer(part)} / ${format.integer(whole)}`
  return (
    <ReportCard title={t('tripReport.kpi.title')}>
      <View style={reportStyles.rows}>
        <ReportRow label={t('tripReport.kpi.stops')} value={ratio(done, stops.length)} />
        {packages === null ? null : <ReportRow label={t('tripReport.kpi.delivered')} value={ratio(packages.delivered, packages.loaded)} />}
        <ReportRow
          label={t('tripReport.kpi.issues')}
          value={format.integer(issues)}
          {...(packages === null ? {} : { note: t('tripReport.kpi.issuesNote', { count: packages.withIssue }) })}
        />
        <LoadingTimeRow loading={report.loading} />
        {deliveryMinutes === null ? null : (
          <ReportRow
            label={t('tripReport.kpi.deliveryTime')}
            value={duration(deliveryMinutes)}
            note={t('tripReport.server.deliveryTimeNote')}
          />
        )}
      </View>
    </ReportCard>
  )
}

function LoadingTimeRow({ loading }: { loading: TripReport['loading'] }) {
  const t = useT()
  const format = useFormat()
  const duration = useDuration()
  const label = t('tripReport.kpi.loadingTime')
  const start = loading?.startedAt
  const end = loading?.completedAt
  if (!start || !end) return <ReportRow label={label} value={t('tripReport.duration.none')} note={t('tripReport.kpi.noTime')} />
  return (
    <ReportRow
      label={label}
      value={duration((Date.parse(end) - Date.parse(start)) / 60_000)}
      note={t('tripReport.kpi.timeRange', { start: format.time(start), end: format.time(end), date: format.date(end) })}
    />
  )
}
