import { Clock, Undo2 } from 'lucide-react-native'
import { View } from 'react-native'

import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { OptimizeRoute } from './OptimizeRoute'
import type { StopOrder } from './useStopOrder'

type StopOrderActionsProps = {
  readonly order: StopOrder
  /** Chuyến đã chốt thứ tự mà chưa có tuyến: có việc tính lại giờ đến để làm. */
  readonly noRoute: boolean
}

/**
 * Các việc phụ dưới danh sách điểm giao: trả về thứ tự cũ, tính lại giờ đến, tối ưu tuyến. Chuyến đã chốt mà đang sắp dở thì không mời
 * tối ưu tuyến: hai việc cùng đổi một thứ tự, phải xong việc đang làm trước.
 */
export function StopOrderActions({ order, noRoute }: StopOrderActionsProps) {
  const t = useT()
  const styles = useStyles()
  if (!order.editable || order.ids.length === 0) return null
  return (
    <View style={styles.actions}>
      {order.changed ? (
        <Button variant="secondary" icon={Undo2} disabled={order.busy} onPress={order.undo}>
          {t('stopOrder.reset')}
        </Button>
      ) : null}
      {order.confirmed && !order.changed && noRoute ? (
        <Button variant="secondary" icon={Clock} write loading={order.recalculating} disabled={order.busy && !order.recalculating} onPress={order.recalculate}>
          {t('stopOrder.recalculate')}
        </Button>
      ) : null}
      {order.confirmed && order.changed ? null : <OptimizeRoute order={order} />}
    </View>
  )
}

const useStyles = createStyles(() => ({
  actions: { gap: space[2] },
}))
