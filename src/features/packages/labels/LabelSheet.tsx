import { Printer, Share2 } from 'lucide-react-native'
import { useState } from 'react'
import { StyleSheet } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { printPdf, sharePdf } from '@/lib/pdf-file'

import type { LabelFile } from './useLabelPdf'

/** Tờ "Nhãn đã sẵn sàng": mở hộp in, hoặc hộp chia sẻ khi máy có. Lỗi nói ngay trong tờ. */
export function LabelSheet({ file, open, onClose }: { file: LabelFile; open: boolean; onClose: () => void }) {
  const t = useT()
  const [running, setRunning] = useState<'print' | 'share' | null>(null)
  const [failure, setFailure] = useState<unknown>(null)

  async function run(kind: 'print' | 'share', work: () => Promise<void>) {
    setRunning(kind)
    setFailure(null)
    try {
      await work()
    } catch (error) {
      setFailure(error)
    } finally {
      setRunning(null)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('companyPackages.labels.ready')}
      description={t('companyPackages.labels.readyDescription', { file: file.name })}
      footer={
        <>
          <Button variant="secondary" style={styles.button} onPress={onClose}>
            {t('common.close')}
          </Button>
          <Button
            icon={Printer}
            style={styles.button}
            loading={running === 'print'}
            disabled={running === 'share'}
            onPress={() => void run('print', () => printPdf(file.uri))}>
            {t('companyPackages.labels.send')}
          </Button>
        </>
      }>
      {failure === null ? null : <Banner tone="danger">{dataErrorMessage(failure, t)}</Banner>}
      {file.shareable ? (
        <Button
          variant="secondary"
          icon={Share2}
          loading={running === 'share'}
          disabled={running === 'print'}
          onPress={() => void run('share', () => sharePdf(file.uri, t('companyPackages.labels.share')))}>
          {t('companyPackages.labels.share')}
        </Button>
      ) : null}
    </Sheet>
  )
}

const styles = StyleSheet.create({ button: { flex: 1 } })
