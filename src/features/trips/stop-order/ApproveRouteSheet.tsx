import { View } from 'react-native'

import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { OrderCompare } from './OrderCompare'
import { mayHaveLivePlan, type LoadPlanState, type RouteProposal } from './stop-order-model'

/** Câu hỏi chụp lúc bấm duyệt: tờ giữ nguyên lời trong lúc chuyến đang được đọc lại theo thứ tự mới. */
export type AskedRoute = {
  readonly proposal: RouteProposal
  /** Thứ tự giao đang lưu lúc hỏi. */
  readonly before: readonly string[]
  /** Duyệt xong thì chuyến giao theo thứ tự khác `before`. */
  readonly reorders: boolean
  /** Phương án xếp hàng của chuyến lúc hỏi: còn cái dùng được thì duyệt xong là mất. */
  readonly plans: LoadPlanState
}

type ApproveRouteSheetProps = {
  /** `null` là tờ đóng. */
  readonly asked: AskedRoute | null
  readonly nameOf: (id: string) => string
  readonly pending: boolean
  readonly onApprove: () => void
  readonly onClose: () => void
}

/** Hỏi một lần trước khi duyệt tuyến làm đổi thứ tự giao, hoặc làm phương án xếp hàng đang có lỗi thời. */
export function ApproveRouteSheet({ asked, nameOf, pending, onApprove, onClose }: ApproveRouteSheetProps) {
  const t = useT()
  const styles = useStyles()
  const label = asked?.proposal.label ?? ''
  const reorders = asked?.reorders === true
  return (
    <Sheet
      open={asked !== null}
      onClose={onClose}
      busy={pending}
      title={t(reorders ? 'stopOrder.dialog.approveTitle' : 'stopOrder.dialog.approveSameTitle', { label })}
      description={[
        t(reorders ? 'stopOrder.dialog.approveBody' : 'stopOrder.dialog.approveSameBody'),
        ...(asked && mayHaveLivePlan(asked.plans) ? [t(asked.plans === 'live' ? 'stopOrder.dialog.approveStale' : 'stopOrder.dialog.staleIfAny')] : []),
      ].join(' ')}
      footer={
        <View style={styles.buttons}>
          <Button write loading={pending} onPress={onApprove}>
            {t('stopOrder.dialog.approve', { label })}
          </Button>
          <Button variant="secondary" disabled={pending} onPress={onClose}>
            {t(reorders ? 'stopOrder.dialog.cancel' : 'stopOrder.dialog.approveLater')}
          </Button>
        </View>
      }>
      {asked?.reorders ? <OrderCompare before={asked.before} after={asked.proposal.stopIds} nameOf={nameOf} /> : null}
    </Sheet>
  )
}

const useStyles = createStyles(() => ({
  buttons: { flex: 1, gap: space[2] },
}))
