import { useRouter } from 'expo-router'
import { FileText } from 'lucide-react-native'

import { Button } from '@/components/Button'
import { useT } from '@/lib/i18n'

import { useTripReportAvailable } from '../report/useTripReportQuery'
import { tripReportPath } from '../trip-routes'
import type { ServerTripDetail } from '../trips-model'

/** Lối sang các màn chỉ đọc khác của một chuyến của máy chủ. Báo cáo chỉ có khi chuyến đã giao hoặc bị huỷ lúc đang vận chuyển. */
export function ServerTripLinks({ detail }: { readonly detail: ServerTripDetail }) {
  const t = useT()
  const router = useRouter()
  const reportable = detail.status === 'DELIVERED' || detail.cancelledInTransit === true
  const report = useTripReportAvailable() && reportable
  if (!report) return null
  return (
    <Button variant="secondary" icon={FileText} onPress={() => router.push(tripReportPath(detail.id))}>
      {t('tripReport.open')}
    </Button>
  )
}
