import { FileText } from 'lucide-react-native'
import { useState } from 'react'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { PdfSheet } from '@/components/PdfSheet'
import { dataErrorMessage, useT } from '@/lib/i18n'

import type { DashboardSummary } from '../dashboard-summary'
import { useCanExportReport, useReportPdf } from './useReportPdf'

/** "Xuất báo cáo" của kỳ đang xem: máy dựng PDF rồi mở tờ chia sẻ / in. Không vẽ gì khi người xem hay bản cài không xuất được. */
export function ExportReport({ summary }: { summary: DashboardSummary }) {
  const t = useT()
  const allowed = useCanExportReport()
  const report = useReportPdf()
  const [open, setOpen] = useState(false)
  if (!allowed) return null

  return (
    <>
      {report.isError ? <Banner tone="danger">{dataErrorMessage(report.error, t)}</Banner> : null}
      <Button variant="secondary" icon={FileText} loading={report.isPending} onPress={() => report.mutate(summary, { onSuccess: () => setOpen(true) })}>
        {t('manager.export.button')}
      </Button>
      {report.data === undefined ? null : (
        <PdfSheet
          file={report.data}
          open={open}
          onClose={() => setOpen(false)}
          title={t('overview.report.ready')}
          description={t('overview.report.readyDescription', { file: report.data.name })}
          primary="share"
        />
      )}
    </>
  )
}
