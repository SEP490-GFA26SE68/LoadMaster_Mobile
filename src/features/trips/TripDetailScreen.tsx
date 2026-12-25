import { useRouter } from 'expo-router'
import { ArrowLeft, Navigation } from 'lucide-react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { useCan } from '@/features/auth/AuthProvider'
import { WorkActions } from '@/features/assistant/WorkActions'
import { liveTripPath } from '@/features/monitoring/live-routes'
import { ProofCard } from '@/features/proof/ProofCard'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { CargoCard } from './detail/CargoCard'
import { ManualConfirmCard } from './detail/ManualConfirmCard'
import { ProgressCard } from './detail/ProgressCard'
import { RequirementsCard } from './detail/RequirementsCard'
import { RouteCard } from './detail/RouteCard'
import { ServerRouteCard } from './detail/ServerRouteCard'
import { ServerSummaryBand } from './detail/ServerSummaryBand'
import { ServerTripLinks } from './detail/ServerTripLinks'
import { ShortageCard } from './detail/ShortageCard'
import { TripBanners } from './detail/TripBanners'
import { TripSummaryBand } from './detail/TripSummaryBand'
import { VehicleFactsCard } from './detail/VehicleFactsCard'
import { TRIP_LIST } from './trip-routes'
import { RouteProposalsCard } from './stop-order/RouteProposalsCard'
import { hasStopOrderFooter, StopOrderFooter } from './stop-order/StopOrderFooter'
import { useStopOrder, type StopOrder } from './stop-order/useStopOrder'
import { detailPhase, type FullTripDetail, type ServerTripDetail } from './trips-model'
import { useRefreshTrip, useTripDetail, useTripsCapabilities } from './useTripsQueries'

/**
 * Chi tiết một chuyến của điều phối viên và quản lý công ty (như `TripDetailPage` của web, phần đọc), một cột cho điện thoại: banner theo
 * pha, hai thẻ chờ điều phối viên quyết (kiện kho báo thiếu, xác nhận tay — như web, đứng trước mọi thứ khác), tiến trình, sơ đồ tuyến,
 * tóm tắt hàng hoá, yêu cầu giao, phương tiện. Hai việc làm được ở đây: quyết hai thẻ chờ, và khi chuyến còn Nháp hoặc Đã lập kế hoạch thì
 * chốt thứ tự điểm giao (`useStopOrder`: giữ, tự sắp lại, hoặc tối ưu tuyến nếu muốn). Nút chính duy nhất nằm ở chân màn: "Chốt thứ tự",
 * hoặc mở màn Giám sát khi chuyến đang vận chuyển và người xem có quyền. Lỗi đọc lại khi đã có dữ liệu thì giữ dữ liệu, kèm một dải lỗi ở
 * đầu. Chuyến đã rời kho có thẻ bằng chứng giao hàng khi tài xế đã lưu ảnh, chữ ký. Chuyến đọc từ máy chủ chỉ có đầu chuyến và các điểm (`ServerTripDetail`): màn vẽ phần đó cùng hai thẻ chờ quyết, không
 * vẽ thẻ nào của kho mẫu thiếu số.
 */
export function TripDetailScreen({ tripId }: { readonly tripId: string }) {
  const t = useT()
  const can = useCan()
  const router = useRouter()
  const capabilities = useTripsCapabilities()
  const detail = useTripDetail(tripId)
  const refresh = useRefreshTrip(tripId)
  const data = detail.data
  const order = useStopOrder(tripId, data)
  const phase = data === undefined ? undefined : detailPhase(data)
  const back = () => (router.canGoBack() ? router.back() : router.replace(TRIP_LIST))
  const monitor = data?.status === 'IN_TRANSIT' && can('monitoring.view')

  return (
    <Screen
      title={tripId}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page={`/chuyen/${tripId}`} title={tripId} />}
      // Một chuyến là một đối tượng chính: tên, trạng thái và dòng xe nằm trên dải trời và cuộn đi cùng nội dung (hero), không chiếm chỗ cố định
      hero={data === undefined ? undefined : data.kind === 'full' ? <TripSummaryBand detail={data} /> : <ServerSummaryBand detail={data} />}
      scroll={data !== undefined}
      refresh={refresh}
      footer={
        monitor ? (
          <Button icon={Navigation} onPress={() => router.push(liveTripPath(tripId))}>
            {t('companyTrips.detail.monitor')}
          </Button>
        ) : hasStopOrderFooter(order) ? (
          <StopOrderFooter order={order} />
        ) : undefined
      }>
      {data ? (
        <>
          {detail.isError ? <Banner tone="danger">{dataErrorMessage(detail.error, t)}</Banner> : null}
          {data.kind === 'full' ? <TripBanners detail={data} /> : <ServerBanners detail={data} />}
          <ShortageCard tripId={tripId} enabled={capabilities.shortages && phase === 'loading'} />
          <ManualConfirmCard tripId={tripId} enabled={capabilities.manualConfirms && (phase === 'loading' || phase === 'delivering')} />
          <ProofCard tripId={tripId} enabled={phase === 'delivering' || phase === 'completed' || phase === 'cancelled'} />
          {data.kind === 'full' ? (
            <FullCards detail={data} order={order} requirements={capabilities.requirements} />
          ) : (
            <ServerCards detail={data} order={order} />
          )}
        </>
      ) : detail.isError ? (
        <ErrorState message={dataErrorMessage(detail.error, t)} onRetry={() => void detail.refetch()} />
      ) : (
        <LoadingState label={t('trips.detail.loading')} shape="detail" fill />
      )}
    </Screen>
  )
}

/** Phần máy chủ trả: lối sang phương án, báo cáo, điểm giao của chuyến và các đề xuất tuyến nếu đã tối ưu tuyến. */
function ServerCards({ detail, order }: { readonly detail: ServerTripDetail; readonly order: StopOrder }) {
  return (
    <>
      <ServerTripLinks detail={detail} />
      <ServerRouteCard detail={detail} order={order} />
      <RouteProposalsCard order={order} />
    </>
  )
}

/** Các thẻ chỉ kho mẫu có số: tiến trình, sơ đồ tuyến, tóm tắt hàng, yêu cầu giao, phương tiện. */
function FullCards({ detail, order, requirements }: { readonly detail: FullTripDetail; readonly order: StopOrder; readonly requirements: boolean }) {
  const { phase } = detail.trip
  return (
    <>
      <ProgressCard detail={detail} />
      <RouteCard detail={detail} order={order} />
      {/* Chuyến đang giao / đã giao: tóm tắt hàng nhường chỗ cho tiến độ giao ở sơ đồ tuyến (như web) */}
      {phase === 'delivering' || phase === 'completed' ? null : <CargoCard detail={detail} />}
      <RequirementsCard trip={detail.trip} enabled={requirements} />
      <VehicleFactsCard detail={detail} />
    </>
  )
}

/** Chuyến của máy chủ: một dòng nói màn chỉ có phần máy chủ trả, và lý do huỷ khi chuyến đã huỷ. */
function ServerBanners({ detail }: { detail: ServerTripDetail }) {
  const t = useT()
  return (
    <>
      {detail.cancelReason === undefined ? null : <Banner tone="danger">{t('officeServer.trips.cancelled', { reason: detail.cancelReason })}</Banner>}
      <Banner tone="info">{t('officeServer.trips.note')}</Banner>
    </>
  )
}
