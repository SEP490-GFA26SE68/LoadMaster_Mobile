import { useMutation } from '@tanstack/react-query'

import { useCan } from '@/features/auth/AuthProvider'
import { canSharePdf, savePdf, supportsPdf } from '@/lib/pdf-file'

import { fetchLabels, fetchTripLabels } from '../packages-api'
import { usePackagesCapabilities } from '../usePackagesQueries'

import { labelFileName } from './label-file'

/** Nhãn của các kiện đã chọn (tối đa `MAX_LABELS`), hoặc của mọi kiện một chuyến đang giữ. */
export type LabelSource = { readonly packageIds: readonly string[] } | { readonly tripId: string }

export type LabelFile = { readonly uri: string; readonly name: string; readonly shareable: boolean }

/** Người xem in nhãn được: đủ quyền, nguồn dựng được nhãn và bản cài ghi, in được tệp. */
export function useCanPrintLabels(): boolean {
  const can = useCan()
  const { labels } = usePackagesCapabilities()
  return can('labels.print') && labels && supportsPdf()
}

/** Tải tệp nhãn của máy chủ và ghi vào bộ nhớ đệm. Không giữ ở cache Query: in lại luôn là tệp mới dựng. */
export function useLabelPdf() {
  return useMutation({
    mutationFn: async ({ source, fileStem }: { source: LabelSource; fileStem: string }): Promise<LabelFile> => {
      const bytes = 'tripId' in source ? await fetchTripLabels(source.tripId) : await fetchLabels(source.packageIds)
      const name = labelFileName(fileStem)
      return { uri: savePdf(name, bytes), name, shareable: await canSharePdf() }
    },
  })
}
