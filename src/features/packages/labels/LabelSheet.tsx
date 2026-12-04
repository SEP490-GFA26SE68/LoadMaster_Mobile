import { PdfSheet } from '@/components/PdfSheet'
import { useT } from '@/lib/i18n'
import type { PdfFile } from '@/lib/pdf-file'

/** Tờ "Nhãn đã sẵn sàng": nút chính mở hộp in. */
export function LabelSheet({ file, open, onClose }: { file: PdfFile; open: boolean; onClose: () => void }) {
  const t = useT()
  return (
    <PdfSheet
      file={file}
      open={open}
      onClose={onClose}
      title={t('companyPackages.labels.ready')}
      description={t('companyPackages.labels.readyDescription', { file: file.name })}
      primary="print"
    />
  )
}
