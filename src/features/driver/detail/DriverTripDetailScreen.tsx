import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

import { useDriverTripDetailQuery } from '../useDriverQueries'
import { DepotCard } from './DepotCard'
import { DispatcherCard } from './DispatcherCard'
import { StopsTimelineSection } from './StopsTimeline'
import { TripDetailFooter } from './TripDetailFooter'
import { TripDetailHero } from './TripDetailHeroCard'
import { TripRouteMapSection } from './TripDetailMap'
import { VehicleDetailCard } from './VehicleDetailCard'

/**
 * Màn hình Chi tiết Chuyến đi dành riêng cho Tài xế:
 * Xem thông tin kho xuất phát, xe, bản đồ tuyến, toàn bộ các điểm dừng với thông tin người nhận,
 * nút gọi điện 1 chạm và danh sách các kiện hàng.
 */
export function DriverTripDetailScreen({ tripId }: { readonly tripId: string }) {
  const t = useT()
  const router = useRouter()
  const query = useDriverTripDetailQuery(tripId)

  const back = () => (router.canGoBack() ? router.back() : router.replace('/trips'))
  const data = query.data

  return (
    <Screen
      title={data?.code ?? t('driver.detail.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      scroll={data !== undefined}
      refresh={data !== undefined ? { refreshing: query.isRefetching, onRefresh: () => void query.refetch() } : undefined}
      hero={data ? <TripDetailHero detail={data} /> : undefined}
      footer={data ? <TripDetailFooter detail={data} /> : undefined}>
      {data ? (
        <View style={styles.content}>
          {data.dispatcher ? <DispatcherCard dispatcher={data.dispatcher} /> : null}
          <DepotCard detail={data} />
          <VehicleDetailCard detail={data} />
          <TripRouteMapSection detail={data} />
          <StopsTimelineSection stops={data.stops} />
        </View>
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('driver.detail.loading')} shape="detail" fill />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  // Screen(scroll=true) đã có paddingHorizontal và maxWidth: tránh lồng padding kép làm hẹp thẻ trên màn nhỏ
  content: {
    width: '100%',
    gap: space[4],
  },
})
