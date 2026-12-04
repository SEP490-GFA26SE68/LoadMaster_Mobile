import { Printer } from 'lucide-react-native'
import { useState, type ReactNode } from 'react'

import { Banner } from '@/components/Banner'
import { Button, type ButtonProps } from '@/components/Button'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { LabelSheet } from './LabelSheet'
import { useCanPrintLabels, useLabelPdf, type LabelSource } from './useLabelPdf'

type LabelButtonProps = Pick<ButtonProps, 'variant' | 'disabled' | 'accessibilityLabel'> & {
  source: LabelSource
  /** Phần mã của tên tệp (mã kiện, mã chuyến). */
  fileStem: string
  children: ReactNode
}

/** Nút In nhãn: tải tệp PDF máy chủ dựng rồi mở tờ in / chia sẻ. Không vẽ gì khi người xem, nguồn hay bản cài không in được nhãn. */
export function LabelButton({ source, fileStem, variant = 'secondary', disabled, accessibilityLabel, children }: LabelButtonProps) {
  const t = useT()
  const allowed = useCanPrintLabels()
  const pdf = useLabelPdf()
  const [open, setOpen] = useState(false)
  if (!allowed) return null

  return (
    <>
      {pdf.isError ? <Banner tone="danger">{dataErrorMessage(pdf.error, t)}</Banner> : null}
      <Button
        write
        icon={Printer}
        variant={variant}
        loading={pdf.isPending}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel}
        onPress={() => pdf.mutate({ source, fileStem }, { onSuccess: () => setOpen(true) })}>
        {children}
      </Button>
      {pdf.data === undefined ? null : <LabelSheet file={pdf.data} open={open} onClose={() => setOpen(false)} />}
    </>
  )
}
