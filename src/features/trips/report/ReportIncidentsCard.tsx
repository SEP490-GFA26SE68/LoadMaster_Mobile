import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { MockResultTag } from '@/components/Chip'
import { ExceptionStatusChip } from '@/features/monitoring/monitoring-chips'
import { useMoment } from '@/features/monitoring/useMoment'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { ReportCard, reportStyles } from './report-ui'
import type { ReportException, ReportReroute, TripReport } from './trip-report-model'

/** Sự cố cấp chuyến và các lần đổi tuyến. Quãng đường, thời gian của tuyến khác là ước lượng theo hệ số nên mang MOCK RESULT. */
export function ReportIncidentsCard({ exceptions, reroutes }: Pick<TripReport, 'exceptions' | 'reroutes'>) {
  const { colors } = useTheme()
  const t = useT()
  return (
    <ReportCard title={t('tripReport.incidents.title')}>
      {exceptions.length === 0 ? (
        <AppText color={colors.text2}>{t('tripReport.incidents.none')}</AppText>
      ) : (
        <View style={reportStyles.list}>
          {exceptions.map((exception) => (
            <ExceptionItem key={exception.id} exception={exception} />
          ))}
        </View>
      )}
      {reroutes.length === 0 ? null : (
        <View style={reportStyles.item}>
          <AppText variant="label">{t('tripReport.incidents.reroutes')}</AppText>
          <MockResultTag />
          {reroutes.map((reroute) => (
            <RerouteLine key={reroute.confirmedAt} reroute={reroute} />
          ))}
        </View>
      )}
    </ReportCard>
  )
}

function ExceptionItem({ exception }: { exception: ReportException }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const moment = useMoment()
  const nameOf = (name: string) => name || t('monitoring.exceptions.unknownUser')
  const { reportedAt, resolvedAt, stopNumber } = exception
  const facts = [
    ...(reportedAt === null ? [] : [t('monitoring.exceptions.reported', { time: moment(reportedAt), name: nameOf(exception.reportedBy) })]),
    ...(exception.delayMinutes === 0 ? [] : [t('monitoring.exceptions.delay', { count: exception.delayMinutes })]),
    ...(stopNumber === null ? [] : [t('monitoring.exceptions.atStop', { number: format.integer(stopNumber) })]),
  ].join(' · ')
  return (
    <View style={reportStyles.item}>
      <AppText variant="label">{t(`common.tripExceptionTypes.${exception.type}`)}</AppText>
      <ExceptionStatusChip status={exception.status} />
      {exception.description === '' ? null : <AppText>{exception.description}</AppText>}
      <AppText color={colors.text2}>{facts}</AppText>
      {resolvedAt === null ? null : (
        <AppText color={colors.text2}>{t('monitoring.exceptions.resolved', { time: moment(resolvedAt), name: nameOf(exception.resolvedBy) })}</AppText>
      )}
      {exception.resolutionNote === '' ? null : <AppText color={colors.text2}>{t('liveTrip.resolutionNote', { note: exception.resolutionNote })}</AppText>}
    </View>
  )
}

function RerouteLine({ reroute }: { reroute: ReportReroute }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const moment = useMoment()
  return (
    <AppText color={colors.text2}>
      {t('monitoring.reroute.current', {
        time: moment(reroute.confirmedAt),
        route: t(`monitoring.reroute.routes.${reroute.route}`),
        km: format.decimal(reroute.distanceKm),
        minutes: format.integer(reroute.durationMinutes),
        number: format.integer(reroute.stopNumber),
      })}
    </AppText>
  )
}
