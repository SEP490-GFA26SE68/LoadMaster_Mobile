import { useRouter } from 'expo-router'
import { Box, FileText } from 'lucide-react-native'

import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'

import { useTripPlanAvailable } from '../plan/useTripPlanQuery'
import { useTripReportAvailable } from '../report/useTripReportQuery'
import { tripPlanPath, tripReportPath } from '../trip-routes'
import type { ServerTripDetail } from '../trips-model'

/**
 * Lối sang các màn chỉ đọc khác của một chuyến của máy chủ. Phương án 3D có từ lúc chuyến đã lập kế hoạch; báo cáo chỉ có khi chuyến đã giao
 * hoặc bị huỷ lúc đang vận chuyển.
 */
export function ServerTripLinks({ detail }: { readonly detail: ServerTripDetail }) {
  const t = useT()
  const router = useRouter()
  const plan = useTripPlanAvailable() && detail.status !== 'DRAFT' && detail.status !== 'CANCELLED'
  const report = useTripReportAvailable() && (detail.status === 'DELIVERED' || detail.cancelledInTransit === true)
  return (
    <>
      {plan ? (
        <Button variant="secondary" icon={Box} onPress={() => router.push(tripPlanPath(detail.id))}>
          {t('tripPlan.open')}
        </Button>
      ) : null}
      {report ? (
        <Button variant="secondary" icon={FileText} onPress={() => router.push(tripReportPath(detail.id))}>
          {t('tripReport.open')}
        </Button>
      ) : null}
    </>
  )
}
