import { Printer, Share2, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { StyleSheet } from 'react-native'

import { dataErrorMessage, useT } from '@/lib/i18n'
import { printPdf, sharePdf, type PdfFile } from '@/lib/pdf-file'

import { Banner } from './Banner'
import { Button } from './Button'
import { Sheet } from './Sheet'

type PdfSheetProps = {
  file: PdfFile
  open: boolean
  onClose: () => void
  title: string
  description: string
  /** Việc của nút chính; việc còn lại là nút phụ trong tờ. Máy không có hộp chia sẻ thì chỉ còn in. */
  primary: PdfAction
}

type PdfAction = 'print' | 'share'

const ICON: Readonly<Record<PdfAction, LucideIcon>> = { print: Printer, share: Share2 }

/** Tờ "tệp PDF đã sẵn sàng": mở hộp in, hoặc hộp chia sẻ khi máy có. Lỗi nói ngay trong tờ. */
export function PdfSheet({ file, open, onClose, title, description, primary }: PdfSheetProps) {
  const t = useT()
  const [running, setRunning] = useState<PdfAction | null>(null)
  const [failure, setFailure] = useState<unknown>(null)
  const main = file.shareable ? primary : 'print'
  const other = main === 'print' ? 'share' : 'print'

  async function run(action: PdfAction) {
    setRunning(action)
    setFailure(null)
    try {
      await (action === 'print' ? printPdf(file.uri) : sharePdf(file.uri, t('common.pdf.share')))
    } catch (error) {
      setFailure(error)
    } finally {
      setRunning(null)
    }
  }

  const actionProps = (action: PdfAction) => ({
    icon: ICON[action],
    loading: running === action,
    disabled: running !== null && running !== action,
    onPress: () => void run(action),
    children: t(`common.pdf.${action}`),
  })

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" style={styles.button} onPress={onClose}>
            {t('common.close')}
          </Button>
          <Button style={styles.button} {...actionProps(main)} />
        </>
      }>
      {failure === null ? null : <Banner tone="danger">{dataErrorMessage(failure, t)}</Banner>}
      {file.shareable ? <Button variant="secondary" {...actionProps(other)} /> : null}
    </Sheet>
  )
}

const styles = StyleSheet.create({ button: { flex: 1 } })
