import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { CONTENT_MAX_WIDTH, space } from '@/theme/tokens'

import { TRIP_LIST } from '../trip-routes'
import { ReportIncidentsCard } from './ReportIncidentsCard'
import { ReportInfoCard } from './ReportInfoCard'
import { ReportManualCard } from './ReportManualCard'
import { ReportResultCard } from './ReportResultCard'
import { ReportStopsCard } from './ReportStopsCard'
import { ReportVerifyCard } from './ReportVerifyCard'
import type { TripReport } from './trip-report-model'
import { useTripReport } from './useTripReportQuery'

/**
 * Báo cáo của một chuyến đã giao hoặc bị huỷ lúc đang vận chuyển (bản web là `/chuyen/:id/bao-cao`), chỉ đọc. Không có bản in: in và xuất
 * là việc của web. Đọc lại bị lỗi khi đã có báo cáo thì giữ báo cáo kèm dải lỗi ở đầu.
 */
export function TripReportScreen({ tripId }: { tripId: string }) {
  const { colors } = useTheme()
  const t = useT()
  const router = useRouter()
  const query = useTripReport(tripId)
  const [refreshing, setRefreshing] = useState(false)
  const back = () => (router.canGoBack() ? router.back() : router.replace(TRIP_LIST))

  function handleRefresh() {
    setRefreshing(true)
    void query.refetch().finally(() => setRefreshing(false))
  }

  return (
    <Screen title={t('tripReport.title')} leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}>
      {query.data === undefined ? (
        query.isError ? (
          <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
        ) : (
          <LoadingState label={t('tripReport.loading')} shape="detail" fill />
        )
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}>
          {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
          <ReportBody report={query.data} />
        </ScrollView>
      )}
    </Screen>
  )
}

function ReportBody({ report }: { report: TripReport }) {
  const { colors } = useTheme()
  const t = useT()
  return (
    <>
      <ReportHead report={report} />
      <CancellationBanner cancellation={report.cancellation} />
      <ReportResultCard report={report} />
      <ReportStopsCard stops={report.stops} />
      <ReportInfoCard report={report} />
      <ReportVerifyCard verifications={report.verifications} />
      <ReportIncidentsCard exceptions={report.exceptions} reroutes={report.reroutes} />
      <ReportManualCard confirms={report.manualConfirms} />
      <AppText variant="meta" color={colors.text3}>
        {t('tripReport.server.source')}
      </AppText>
    </>
  )
}

function ReportHead({ report }: { report: TripReport }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const { packages, stops } = report
  const issues = stops.reduce((sum, stop) => sum + stop.issues, 0)
  return (
    <View style={styles.head}>
      <AppText variant="heading">{report.tripName === '' ? report.tripCode : `${report.tripCode} · ${report.tripName}`}</AppText>
      {packages === null ? null : (
        <AppText color={colors.text2}>
          {t('tripReport.summary', {
            delivered: format.integer(packages.delivered),
            planned: format.integer(packages.loaded),
            issues: format.integer(issues),
          })}
        </AppText>
      )}
    </View>
  )
}

function CancellationBanner({ cancellation }: { cancellation: TripReport['cancellation'] }) {
  const t = useT()
  if (cancellation === null) return null
  const reason = t(cancellation.inTransit ? 'tripReport.server.cancelledInTransit' : 'tripReport.server.cancelled', { reason: cancellation.reason })
  const returned = cancellation.returned === null ? '' : `\n${t('tripReport.server.cancelledReturned', { count: cancellation.returned })}`
  return <Banner tone="warning">{`${reason}${returned}`}</Banner>
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: space[4], padding: space[4], paddingBottom: space[8] },
  head: { gap: space[1] },
})
