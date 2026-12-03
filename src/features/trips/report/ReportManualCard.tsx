import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { useMoment } from '@/features/monitoring/useMoment'
import { useFormat, useT } from '@/lib/i18n'
import type { ManualConfirmStatus } from '@/lib/mock-db'
import { useTheme } from '@/theme/theme'
import { type BadgeTone } from '@/theme/tokens'

import { ReportCard, reportStyles } from './report-ui'
import type { ReportManualConfirm, TripReport } from './trip-report-model'

const TONE: Readonly<Record<ManualConfirmStatus, BadgeTone>> = { MANUAL_PENDING: 'warning', MANUAL_APPROVED: 'success', MANUAL_REJECTED: 'danger' }

/** Các xác nhận tay của chuyến kèm người gửi, lý do, người quyết định. */
export function ReportManualCard({ confirms }: { confirms: TripReport['manualConfirms'] }) {
  const { colors } = useTheme()
  const t = useT()
  return (
    <ReportCard title={t('tripReport.manual.title')}>
      {confirms.length === 0 ? (
        <AppText color={colors.text2}>{t('tripReport.manual.none')}</AppText>
      ) : (
        <View style={reportStyles.list}>
          {confirms.map((confirm) => (
            <ConfirmItem key={confirm.id} confirm={confirm} />
          ))}
        </View>
      )}
    </ReportCard>
  )
}

function ConfirmItem({ confirm }: { confirm: ReportManualConfirm }) {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const moment = useMoment()
  const nameOf = (name: string) => name || t('tripReport.manual.unknownUser')
  const context = confirm.step === null ? null : t(`companyTrips.verifyContexts.${confirm.step}`)
  const step =
    context === null || confirm.stopNumber === null ? context : t('tripReport.manual.step', { context, number: format.integer(confirm.stopNumber) })
  const reason = [t(`common.manualConfirmReasons.${confirm.reason ?? 'OTHER'}`), confirm.note].filter((part) => part !== '').join(': ')
  const { requestedAt, decidedAt } = confirm
  return (
    <View style={reportStyles.item}>
      <AppText variant="label" font="mono">
        {confirm.packageCode}
      </AppText>
      {step === null ? null : <AppText color={colors.text2}>{step}</AppText>}
      <Chip tone={TONE[confirm.status]} label={t(`tripReport.manual.statuses.${confirm.status}`)} />
      {requestedAt === null ? null : (
        <AppText color={colors.text2}>{t('tripReport.manual.requested', { time: moment(requestedAt), name: nameOf(confirm.requestedBy), reason })}</AppText>
      )}
      {decidedAt === null || confirm.status === 'MANUAL_PENDING' ? null : (
        <AppText color={colors.text2}>
          {confirm.status === 'MANUAL_REJECTED'
            ? t('tripReport.manual.rejected', { time: moment(decidedAt), name: nameOf(confirm.decidedBy), reason: confirm.decisionNote })
            : t('tripReport.manual.decided', { time: moment(decidedAt), name: nameOf(confirm.decidedBy) })}
        </AppText>
      )}
    </View>
  )
}
