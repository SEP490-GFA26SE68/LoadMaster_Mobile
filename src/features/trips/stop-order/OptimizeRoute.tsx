import { Waypoints } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { StopOrder } from './useStopOrder'
import { mayHaveLivePlan } from './stop-order-model'
import { hasRouteProposals, useLoadPlanState } from './useStopOrderQueries'

/**
 * "Tối ưu tuyến", việc tuỳ chọn. Máy chủ chỉ tính ra các đề xuất chờ duyệt nên bấm là chạy, kể cả khi đang sắp dở; dịch vụ bản đồ lỗi thì
 * yêu cầu được giữ lại và chuyến vẫn chốt thứ tự được trong lúc chờ. Kho mẫu áp tuyến ngay nên hỏi trước khi làm mất phương án xếp hàng
 * hoặc thứ tự đang sắp.
 */
export function OptimizeRoute({ order }: { readonly order: StopOrder }) {
  const t = useT()
  const styles = useStyles()
  const { colors } = useTheme()
  const { optimize } = order
  const [asking, setAsking] = useState(false)
  const proposes = hasRouteProposals()
  const plans = useLoadPlanState(order.tripId, !proposes)
  const asks = !proposes && (order.changed || mayHaveLivePlan(plans))
  const run = () => {
    setAsking(false)
    if (!proposes) order.drop()
    optimize.start()
  }
  return (
    <View style={styles.block}>
      <Button variant="secondary" icon={Waypoints} write loading={optimize.running} disabled={order.busy} onPress={() => (asks ? setAsking(true) : run())}>
        {t('trips.routePlan.optimize')}
      </Button>
      {optimize.running && proposes ? (
        <AppText accessibilityLiveRegion="polite" color={colors.text2}>
          {t(optimize.status === 'RETRY' ? 'trips.optimization.retrying' : 'trips.optimization.waitingMaps')}
        </AppText>
      ) : null}
      {optimize.error && !optimize.running ? <Banner tone="danger">{dataErrorMessage(optimize.error, t)}</Banner> : null}
      {optimize.finished ? (
        <Banner tone="success" onDismiss={optimize.clear}>
          {proposes ? t('trips.optimization.success') : t('trips.routePlan.done', { count: order.savedIds.length })}
        </Banner>
      ) : null}
      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        title={t('stopOrder.dialog.optimizeTitle')}
        description={[
          ...(mayHaveLivePlan(plans) ? [t(plans === 'live' ? 'stopOrder.dialog.optimizeBody' : 'stopOrder.dialog.optimizeIfAny')] : []),
          ...(order.changed ? [t('stopOrder.dialog.optimizeDraft')] : []),
        ].join(' ')}
        footer={
          <View style={styles.buttons}>
            <Button write onPress={run}>
              {t('stopOrder.dialog.optimize')}
            </Button>
            <Button variant="secondary" onPress={() => setAsking(false)}>
              {t('stopOrder.dialog.cancel')}
            </Button>
          </View>
        }
      />
    </View>
  )
}

const useStyles = createStyles(() => ({
  block: { gap: space[2] },
  buttons: { flex: 1, gap: space[2] },
}))
