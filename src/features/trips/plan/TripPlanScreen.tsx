import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useState } from 'react'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { TRIP_LIST } from '../trip-routes'
import { TripPlanView } from './TripPlanView'
import { useTripPlan } from './useTripPlanQuery'

/**
 * Phương án đã duyệt của một chuyến ở dạng 3D, chỉ đọc (bản web là Planner ở chế độ xem). Cùng khung 3D với màn xem phương án của kho, nhưng
 * đọc phương án qua endpoint của quản lý công ty và không có tiến độ xếp. Phương án lỗi thời thì không vẽ.
 */
export function TripPlanScreen({ tripId }: { tripId: string }) {
  const { colors } = useTheme()
  const t = useT()
  const router = useRouter()
  const query = useTripPlan(tripId)
  const data = query.data
  const plan = data?.plan ?? null

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [changed, setChanged] = useState(false)
  const [seen, setSeen] = useState<string | null>(null)
  if (plan !== null && plan.id !== seen) {
    // Chỉnh state ngay trong lúc vẽ (không đợi effect): khung 3D không bao giờ nhận lệnh chọn một kiện của phương án cũ
    setSeen(plan.id)
    if (seen !== null) {
      setChanged(selectedId !== null)
      setSelectedId(null)
    }
  }

  const back = () => (router.canGoBack() ? router.back() : router.replace(TRIP_LIST))
  const refresh = (
    <Button variant="secondary" onPress={() => void query.refetch()}>
      {t('serverWarehouse.guide.refresh')}
    </Button>
  )

  return (
    <Screen
      title={t('warehouse3d.plan.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      below={
        data === undefined ? undefined : (
          <AppText color={colors.skyText2} numberOfLines={1}>
            {[data.code, data.vehicle].filter(Boolean).join(' · ')}
          </AppText>
        )
      }
      scroll={plan?.stale === true}>
      {data === undefined ? (
        query.isError ? (
          <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
        ) : (
          <LoadingState label={t('tripPlan.loading')} />
        )
      ) : plan === null ? (
        <EmptyState title={t('tripPlan.empty.title')} description={t('tripPlan.empty.description')} />
      ) : plan.stale ? (
        <>
          <Banner tone="warning">{t('warehouse3d.plan.stale')}</Banner>
          {refresh}
        </>
      ) : (
        <TripPlanView
          plan={plan}
          selectedId={selectedId}
          onSelect={setSelectedId}
          refresh={refresh}
          notices={
            <>
              {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
              {changed ? (
                <Banner tone="info" onDismiss={() => setChanged(false)}>
                  {t('tripPlan.changed')}
                </Banner>
              ) : null}
            </>
          }
        />
      )}
    </Screen>
  )
}
