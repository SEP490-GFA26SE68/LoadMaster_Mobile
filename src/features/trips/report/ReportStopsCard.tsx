import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { StopDot } from '@/components/StopDot'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { DEADLINE_TONE } from '../detail/looks'
import { ReportCard, ReportRow, reportStyles, useReportMoment } from './report-ui'
import type { ReportStop, TripReport } from './trip-report-model'

/** Từng điểm giao theo thứ tự đi: số kiện, giờ dự kiến và giờ đến thật so với hạn, giờ hoàn tất. */
export function ReportStopsCard({ stops }: { stops: TripReport['stops'] }) {
  const t = useT()
  return (
    <ReportCard title={t('tripReport.stops.title')}>
      <View style={reportStyles.list}>
        {stops.map((stop) => (
          <StopItem key={stop.id} stop={stop} />
        ))}
      </View>
    </ReportCard>
  )
}

function StopItem({ stop }: { stop: ReportStop }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const moment = useReportMoment()
  const completed = stop.completedAt === null ? t(stop.completed ? 'tripReport.server.stopDone' : 'tripReport.stops.notCompleted') : moment(stop.completedAt)
  return (
    <View style={reportStyles.rows}>
      <View style={styles.head}>
        <StopDot number={stop.number} />
        <View style={styles.body}>
          <AppText variant="label">{stop.name}</AppText>
          {stop.address === '' ? null : <AppText color={colors.text2}>{stop.address}</AppText>}
          <ArrivalChip stop={stop} />
        </View>
      </View>
      <ReportRow label={t('tripReport.stops.unloaded')} value={`${format.integer(stop.unloaded)} / ${format.integer(stop.planned)}`} />
      {stop.returned === 0 ? null : <ReportRow label={t('tripReport.stops.returned')} value={format.integer(stop.returned)} />}
      {stop.issues === 0 ? null : <ReportRow label={t('tripReport.stops.issues')} value={format.integer(stop.issues)} />}
      <ReportRow label={t('tripReport.stops.plannedEta')} value={stop.plannedEta === null ? t('tripReport.stops.noEta') : moment(stop.plannedEta)} />
      <ReportRow label={t('tripReport.stops.arrivedAt')} value={stop.arrivedAt === null ? t('tripReport.stops.notArrived') : moment(stop.arrivedAt)} />
      <ReportRow label={t('tripReport.stops.deadline')} value={stop.deadline === null ? t('tripReport.stops.noDeadline') : moment(stop.deadline)} />
      <ReportRow label={t('tripReport.stops.completedAt')} value={completed} />
    </View>
  )
}

/** Đã tới thì so giờ đến thật với hạn; chưa tới thì mức hạn của tuyến. Thiếu số thì không có chip. */
function ArrivalChip({ stop }: { stop: ReportStop }) {
  const t = useT()
  if (stop.arrivedAt !== null) {
    if (stop.arrivedOnTime === null) return null
    return <Chip tone={stop.arrivedOnTime ? 'success' : 'danger'} label={t(stop.arrivedOnTime ? 'common.arrivalStatuses.onTime' : 'common.arrivalStatuses.late')} />
  }
  if (stop.plannedStatus === null) return null
  return <Chip tone={DEADLINE_TONE[stop.plannedStatus]} label={t(`common.deadlineStatuses.${stop.plannedStatus}`)} />
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: space[3] },
  body: { flex: 1, gap: space[1] },
})
