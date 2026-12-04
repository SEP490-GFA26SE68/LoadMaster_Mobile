import { useState } from 'react'
import { StyleSheet } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { useT } from '@/lib/i18n'

import type { PayrollGroup } from './payroll-groups'
import type { PeriodAction } from './useCompanyPayroll'

export type ConfirmAction = Exclude<PeriodAction, 'calculate'>

type ConfirmPeriodSheetProps = {
  readonly group: PayrollGroup
  readonly action: ConfirmAction
  readonly open: boolean
  readonly periodLabel: string
  readonly pending: boolean
  readonly onClose: () => void
  /** `null` khi nguồn dữ liệu đã ghi; lỗi thì trả câu để hiện trong tờ. */
  readonly onConfirm: () => Promise<string | null>
}

/** Tờ hỏi lại trước khi chốt, mở chốt hay xoá bản nháp của một kỳ. Bị từ chối thì câu lỗi hiện trong tờ. Nơi gọi đổi `key` mỗi lần mở. */
export function ConfirmPeriodSheet({ group, action, open, periodLabel, pending, onClose, onConfirm }: ConfirmPeriodSheetProps) {
  const t = useT()
  const [failure, setFailure] = useState<string | null>(null)

  async function confirm() {
    setFailure(null)
    const error = await onConfirm()
    if (error === null) onClose()
    else setFailure(error)
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      busy={pending}
      title={t(`payroll.company.confirm.${action}.title`, { period: periodLabel })}
      description={t(`payroll.company.${group}.confirm.${action}`)}
      footer={
        <>
          <Button variant="secondary" style={styles.flex} disabled={pending} onPress={onClose}>
            {t('payroll.company.confirm.cancel')}
          </Button>
          <Button variant={action === 'deleteDraft' ? 'danger' : 'primary'} style={styles.flex} write loading={pending} onPress={() => void confirm()}>
            {t(`payroll.company.confirm.${action}.submit`)}
          </Button>
        </>
      }>
      {failure === null ? null : <Banner tone="danger">{failure}</Banner>}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
})
