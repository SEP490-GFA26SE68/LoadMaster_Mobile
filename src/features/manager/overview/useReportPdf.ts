import { useMutation } from '@tanstack/react-query'

import { useCan } from '@/features/auth/AuthProvider'
import { useFormat, useLocale, useT } from '@/lib/i18n'
import { canSharePdf, htmlToPdf, savePdf, supportsPdf, type PdfFile } from '@/lib/pdf-file'

import type { DashboardSummary } from '../dashboard-summary'
import { useDashboardCapabilities } from '../useDashboardQueries'
import { reportFileName, reportHtml } from './report-html'

/** Người xem xuất báo cáo được: đủ quyền và bản cài dựng, ghi được tệp PDF. */
export function useCanExportReport(): boolean {
  return useCan()('reports.export') && supportsPdf()
}

/** Dựng báo cáo của kỳ đang xem thành tệp PDF ngay trên máy, không gọi mạng. Không giữ ở cache Query: xuất lại luôn là tệp mới dựng. */
export function useReportPdf() {
  const t = useT()
  const format = useFormat()
  const { locale } = useLocale()
  const { tripDetails, allTrips } = useDashboardCapabilities()
  return useMutation({
    mutationFn: async (summary: DashboardSummary): Promise<PdfFile> => {
      const html = reportHtml(summary, { locale, t, format, exportedAt: new Date(), tripDetails, allTrips })
      const bytes = await htmlToPdf(html)
      const name = reportFileName(summary.period)
      return { uri: savePdf(name, bytes), name, shareable: await canSharePdf() }
    },
  })
}
