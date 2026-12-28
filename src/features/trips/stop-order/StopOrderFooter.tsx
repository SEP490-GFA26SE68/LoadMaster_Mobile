import { Check } from 'lucide-react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { useT, type TFunction } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { ChangeOrderSheet } from './ChangeOrderSheet'
import type { StopOrder, StopOrderResult } from './useStopOrder'

/** Chân màn có gì để hiện: việc chốt đang chờ, lỗi hoặc kết quả của lần gửi vừa rồi. */
export function hasStopOrderFooter(order: StopOrder): boolean {
  return order.confirmable || order.error !== null || order.result !== null
}

/**
 * Chân màn Chi tiết chuyến khi còn chốt được thứ tự giao: nút chính của màn, luôn thấy dù danh sách điểm dài bao nhiêu, kèm câu nói điểm
 * vừa dời tới đâu và kết quả của lần chốt. Lỗi nằm ở đây nên vẫn đọc được khi chuyến đã sang kho và không sửa được nữa.
 */
export function StopOrderFooter({ order }: { readonly order: StopOrder }) {
  const t = useT()
  const { colors } = useTheme()
  const { moved, ids } = order
  return (
    <>
      {order.error === null ? null : <Banner tone="danger">{order.error}</Banner>}
      {order.result === null ? null : (
        <Banner tone={order.result.kind === 'stillNoRoute' ? 'warning' : 'success'} onDismiss={order.dismiss}>
          {resultText(order.result, t)}
        </Banner>
      )}
      {order.changed ? (
        <AppText accessibilityLiveRegion="polite" color={colors.text2}>
          {moved === null ? t('stopOrder.unsaved') : t('stopOrder.moved', { ...moved, total: ids.length })}
        </AppText>
      ) : null}
      {order.confirmable ? (
        <Button icon={Check} write loading={order.confirming} disabled={order.busy && !order.confirming} onPress={order.submit}>
          {t('stopOrder.confirm')}
        </Button>
      ) : null}
      <ChangeOrderSheet order={order} />
    </>
  )
}

function resultText(result: StopOrderResult, t: TFunction): string {
  const done = result.kind === 'saved' ? t('stopOrder.done', { count: result.count }) : t(`stopOrder.${result.kind}`)
  return result.plansStale ? `${done.replace(/\.$/, '')}. ${t('stopOrder.plansStale')}` : done
}
