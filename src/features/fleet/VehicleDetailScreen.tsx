import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'

import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { WorkActions } from '@/features/assistant/WorkActions'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useManualRefresh } from '@/lib/useManualRefresh'

import { FLEET_LIST } from './fleet-routes'
import { useVehicle } from './useFleetQueries'
import { VehicleObstacleCard, VehicleSpecCard } from './VehicleSpecCard'
import { VehicleStateCard } from './VehicleStateCard'

/**
 * Chi tiết một xe (như trang xe của web), chỉ để xem: trạng thái, thông số đã khai, vật cản. Lỗi đọc lại khi đã có dữ liệu thì giữ dữ
 * liệu, kèm một dải lỗi ở đầu.
 */
export function VehicleDetailScreen({ vehicleId }: { readonly vehicleId: string }) {
  const t = useT()
  const router = useRouter()
  const query = useVehicle(vehicleId)
  const refresh = useManualRefresh(query.refetch)
  const { data } = query
  const title = data?.name ?? t('companyFleet.detail.title')
  const back = () => (router.canGoBack() ? router.back() : router.replace(FLEET_LIST))

  return (
    <Screen
      title={title}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/doi-xe" title={title} />}
      scroll={data !== undefined}
      refresh={refresh}>
      {data !== undefined ? (
        <>
          {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
          <VehicleStateCard vehicle={data} />
          <VehicleSpecCard vehicle={data} />
          <VehicleObstacleCard vehicle={data} />
        </>
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('companyFleet.detail.loading')} shape="detail" fill />
      )}
    </Screen>
  )
}
