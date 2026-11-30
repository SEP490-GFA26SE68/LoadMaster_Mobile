import { View } from 'react-native'

import { useFormat, useT } from '@/lib/i18n'

import { ReportCard, ReportRow, reportStyles, useReportMoment } from './report-ui'
import type { TripReport } from './trip-report-model'

/** Thông tin chuyến: giờ xuất phát kế hoạch, xe, tài xế, số kiện theo bước, mốc xếp và giao. */
export function ReportInfoCard({ report }: { report: TripReport }) {
  const t = useT()
  const format = useFormat()
  const moment = useReportMoment()
  const { packages } = report
  const when = (iso: string | null | undefined) => (iso ? moment(iso) : t('tripReport.info.notYet'))
  const vehicle = [report.vehicleName, report.vehiclePlate].filter((part) => part !== '').join(' · ')
  const rows = [
    { label: t('tripReport.server.plannedDeparture'), value: when(report.plannedDeparture) },
    ...(vehicle === '' ? [] : [{ label: t('tripReport.info.vehicle'), value: vehicle }]),
    { label: t('tripReport.info.driver'), value: report.driverName ?? t('tripReport.info.noDriver') },
    ...(report.overrideReason === null ? [] : [{ label: t('tripReport.info.override'), value: report.overrideReason }]),
    ...(packages === null
      ? []
      : [
          { label: t('tripReport.server.total'), value: format.integer(packages.total) },
          { label: t('tripReport.info.staged'), value: format.integer(packages.staged) },
          { label: t('tripReport.server.loaded'), value: format.integer(packages.loaded) },
          { label: t('tripReport.info.damaged'), value: format.integer(packages.damaged) },
          { label: t('tripReport.info.returned'), value: format.integer(packages.returned) },
        ]),
    { label: t('tripReport.info.loadingStarted'), value: when(report.loading?.startedAt) },
    { label: t('tripReport.info.loadingCompleted'), value: when(report.loading?.completedAt) },
    { label: t('tripReport.info.deliveryCompleted'), value: when(report.completedAt) },
  ]
  return (
    <ReportCard title={t('tripReport.info.title')}>
      <View style={reportStyles.rows}>
        {rows.map((row) => (
          <ReportRow key={row.label} label={row.label} value={row.value} />
        ))}
      </View>
    </ReportCard>
  )
}
