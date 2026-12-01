import type { ReactNode } from 'react'
import { StyleSheet } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { useT } from '@/lib/i18n'

type FormSheetProps = {
  readonly open: boolean
  readonly title: string
  readonly description: string
  readonly submitLabel: string
  readonly pending: boolean
  /** Câu lỗi của nguồn dữ liệu; tờ giữ nguyên số đang nhập. */
  readonly failure: string | null
  readonly onClose: () => void
  readonly onSubmit: () => void
  readonly children: ReactNode
}

/** Khung của mọi tờ nhập trong bảng lương công ty: hai nút ở chân tờ, câu từ chối của nguồn dữ liệu ngay dưới các ô. */
export function FormSheet({ open, title, description, submitLabel, pending, failure, onClose, onSubmit, children }: FormSheetProps) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      busy={pending}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" style={styles.flex} disabled={pending} onPress={onClose}>
            {t('payroll.company.confirm.cancel')}
          </Button>
          <Button style={styles.flex} write loading={pending} onPress={onSubmit}>
            {submitLabel}
          </Button>
        </>
      }>
      {children}
      {failure === null ? null : <Banner tone="danger">{failure}</Banner>}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
})
