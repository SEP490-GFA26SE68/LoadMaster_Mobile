import { View } from 'react-native'

import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { OrderCompare } from './OrderCompare'
import type { StopOrder } from './useStopOrder'

/** Hỏi một lần trước khi chốt thứ tự mới của chuyến đang có, hoặc có thể đang có, phương án xếp hàng dùng được: chốt xong phương án đó lỗi thời. */
export function ChangeOrderSheet({ order }: { readonly order: StopOrder }) {
  const t = useT()
  const styles = useStyles()
  return (
    <Sheet
      open={order.asking}
      onClose={order.cancelChange}
      busy={order.confirming}
      title={t('stopOrder.dialog.changeTitle')}
      description={t(order.surelyLosesPlans ? 'stopOrder.dialog.changeBody' : 'stopOrder.dialog.staleIfAny')}
      footer={
        <View style={styles.buttons}>
          <Button write loading={order.confirming} onPress={order.confirmChange}>
            {t('stopOrder.dialog.confirm')}
          </Button>
          <Button variant="secondary" disabled={order.confirming} onPress={order.cancelChange}>
            {t('stopOrder.dialog.cancel')}
          </Button>
        </View>
      }>
      <OrderCompare before={order.savedIds} after={order.ids} nameOf={order.nameOf} />
    </Sheet>
  )
}

const useStyles = createStyles(() => ({
  // Hai câu dài không đứng cạnh nhau được ở điện thoại 360 px
  buttons: { flex: 1, gap: space[2] },
}))
