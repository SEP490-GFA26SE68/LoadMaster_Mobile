import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { ReportCard, ReportRow, reportStyles } from './report-ui'
import type { ReportVerification, TripReport } from './trip-report-model'

/** Cách đối chiếu kiện ở từng bước. Bước chưa đối chiếu kiện nào thì không có dòng; không còn dòng nào thì không có thẻ. */
export function ReportVerifyCard({ verifications }: { verifications: TripReport['verifications'] }) {
  const { colors } = useTheme()
  const t = useT()
  const shown = verifications.filter((row) => row.label + row.manual > 0)
  if (shown.length === 0) return null
  return (
    <ReportCard title={t('tripReport.verify.title')}>
      <View style={reportStyles.rows}>
        {shown.map((row) => (
          <VerifyRow key={row.step} row={row} />
        ))}
      </View>
      <AppText variant="meta" color={colors.text3}>
        {t('tripReport.verify.note')}
      </AppText>
    </ReportCard>
  )
}

function VerifyRow({ row }: { row: ReportVerification }) {
  const t = useT()
  const format = useFormat()
  const parts =
    row.qr === null || row.code === null
      ? [`${t('tripReport.server.byLabel')} ${format.integer(row.label)}`]
      : [`${t('common.verifyMethods.QR')} ${format.integer(row.qr)}`, `${t('common.verifyMethods.CODE')} ${format.integer(row.code)}`]
  const manual = `${t('common.verifyMethods.MANUAL')} ${format.integer(row.manual)}`
  return <ReportRow label={t(`companyTrips.verifyContexts.${row.step}`)} value={[...parts, manual].join(' · ')} />
}
