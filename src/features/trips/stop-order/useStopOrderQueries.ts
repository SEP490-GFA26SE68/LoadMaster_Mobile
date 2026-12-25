import { useIsMutating, useMutation, useMutationState, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { isTransientError } from '@/data/http'

import type { TripDetail } from '../trips-model'
import { refreshTrip, tripKeys, useTripMutation } from '../useTripsQueries'
import { applyConfirmedOrder } from './confirmed-order'
import {
  approveRouteProposal,
  confirmStopOrder,
  fetchActiveRoute,
  fetchHasLivePlan,
  fetchRouteProposals,
  optimizeRoute,
  routeProposalsSupported,
} from './stop-order-api'
import type { RouteJobStatus, StopOrderOutcome } from './stop-order-model'

/** Mọi khoá nằm dưới khoá của chuyến, nên lệnh ghi nào của chuyến cũng làm mới chúng cùng lượt. */
const stopOrderKeys = {
  activeRoute: (tripId: string) => [...tripKeys.trip(tripId), 'active-route'] as const,
  proposals: (tripId: string) => [...tripKeys.trip(tripId), 'route-proposals'] as const,
  livePlan: (tripId: string) => [...tripKeys.trip(tripId), 'live-plan'] as const,
  /** Tiền tố chung của hai lệnh ghi đổi thứ tự (chốt, duyệt đề xuất): mỗi lúc một lệnh. */
  writes: (tripId: string) => [...tripKeys.trip(tripId), 'stop-order'] as const,
  /** Tối ưu tuyến có thể chờ dịch vụ bản đồ rất lâu nên đứng riêng: trong lúc đó vẫn chốt thứ tự được. */
  optimize: (tripId: string) => [...tripKeys.trip(tripId), 'optimize-route'] as const,
}

/** Tối ưu tuyến ở nguồn này sinh đề xuất chờ duyệt. Nguồn chưa sẵn (cấu hình sai) thì coi như không. */
export function hasRouteProposals(): boolean {
  try {
    return routeProposalsSupported()
  } catch {
    return false
  }
}

/** Tuyến đang dùng; `null` là chuyến chưa có tuyến, `undefined` là chưa đọc xong. */
export function useActiveRoute(tripId: string, enabled: boolean) {
  return useQuery({ queryKey: stopOrderKeys.activeRoute(tripId), queryFn: () => fetchActiveRoute(tripId), enabled, staleTime: 0 })
}

export function useRouteProposals(tripId: string, enabled: boolean) {
  return useQuery({ queryKey: stopOrderKeys.proposals(tripId), queryFn: () => fetchRouteProposals(tripId), enabled, staleTime: 0 })
}

/**
 * Chuyến còn phương án xếp hàng chưa lỗi thời, tức đổi thứ tự giao là mất nó. `undefined` là chưa đọc được: nơi hỏi trước coi như có,
 * kể cả chuyến Nháp — thà hỏi thừa một câu còn hơn làm phương án lỗi thời mà không nói trước.
 */
export function useHasLivePlan(tripId: string, enabled: boolean): boolean | undefined {
  return useQuery({ queryKey: stopOrderKeys.livePlan(tripId), queryFn: () => fetchHasLivePlan(tripId), enabled, staleTime: 0 }).data
}

/** Đang có lệnh chốt hoặc duyệt chạy, kể cả lệnh bấm từ lần mở màn trước. */
export function useWritingStopOrder(tripId: string): boolean {
  return useIsMutating({ mutationKey: stopOrderKeys.writes(tripId) }) > 0
}

/**
 * Hỏi ngay lúc bấm, không chờ màn vẽ lại: hai lần chạm liền nhau thì lần sau thấy lệnh của lần trước đang chạy và không gửi nữa.
 */
export function isWritingStopOrder(client: QueryClient, tripId: string): boolean {
  return client.isMutating({ mutationKey: stopOrderKeys.writes(tripId) }) > 0
}

export type ConfirmInput = {
  readonly stopIds: readonly string[]
  /** Gửi lại đúng thứ tự đang lưu để máy chủ tính lại giờ đến. */
  readonly recalculate: boolean
  /** Lúc bấm: lệnh này đổi thứ tự và chuyến còn (hoặc chưa biết có còn) phương án xếp hàng dùng được. */
  readonly losesPlans: boolean
}

/** Chốt thứ tự điểm giao. Gửi lại cùng thứ tự không đổi gì, nên hết giờ chờ thì bấm lại được. */
export function useConfirmStopOrder(tripId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: [...stopOrderKeys.writes(tripId), 'confirm'],
    mutationFn: ({ stopIds }: ConfirmInput) => confirmStopOrder(tripId, stopIds),
    onSettled: (outcome, error) => {
      // Không biết lệnh đã lưu hay chưa: bỏ điều đang nhớ về phương án xếp hàng, chỉ tin lần đọc sau đó
      if (isTransientError(error)) void client.resetQueries({ queryKey: stopOrderKeys.livePlan(tripId), exact: true })
      const written = outcome !== undefined && showOutcome(client, tripId, outcome)
      const shown = refreshTrip(client, tripId)
      // Màn đã hiện thứ tự máy chủ vừa trả: lần đọc lại chạy ngầm. Không thì chờ nó, để màn không hiện thứ tự cũ sau khi báo xong
      return written ? undefined : shown
    },
  })
}

/** Đưa câu trả lời của lần chốt lên màn ngay, không chờ lần đọc lại (mạng yếu). `false`: không dùng được, phải đọc lại. */
function showOutcome(client: QueryClient, tripId: string, outcome: StopOrderOutcome): boolean {
  const detail = client.getQueryData<TripDetail>(tripKeys.detail(tripId))
  if (detail === undefined) return false
  const next = applyConfirmedOrder(detail, outcome)
  if (next === detail) return false
  client.setQueryData(tripKeys.detail(tripId), next)
  const activeRoute = stopOrderKeys.activeRoute(tripId)
  if (!outcome.routeAvailable) client.setQueryData(activeRoute, null)
  // Quãng đường đang hiện là của thứ tự cũ, hoặc đang ghi "chưa có tuyến": bỏ đi và đọc số mới
  else if (outcome.orderChanged || client.getQueryData(activeRoute) === null) void client.resetQueries({ queryKey: activeRoute, exact: true })
  // Cờ riêng: phương án có thể lỗi thời dù thứ tự không đổi (lệch xe, lệch tập kiện)
  if (outcome.loadPlansMarkedStale) client.setQueryData(stopOrderKeys.livePlan(tripId), false)
  return true
}

/**
 * Tối ưu tuyến, là tuỳ chọn. Lần chạy sống ngoài màn: rời Chi tiết chuyến rồi quay lại vẫn thấy đang chạy, và vẫn đọc được lỗi của lần
 * vừa rồi.
 */
export function useOptimizeRoute(tripId: string) {
  const client = useQueryClient()
  const [status, setStatus] = useState<RouteJobStatus>('WAITING')
  const mutation = useMutation({
    mutationKey: stopOrderKeys.optimize(tripId),
    mutationFn: () => optimizeRoute(tripId, setStatus),
    onSettled: () => refreshTrip(client, tripId),
  })
  const last = useMutationState({ filters: { mutationKey: stopOrderKeys.optimize(tripId), exact: true } }).at(-1)
  const start = () => {
    if (client.isMutating({ mutationKey: stopOrderKeys.optimize(tripId) }) > 0) return
    setStatus('WAITING')
    mutation.mutate()
  }
  return {
    start,
    running: last?.status === 'pending',
    status,
    error: last?.status === 'error' ? last.error : null,
    /** Lần chạy bấm ở chính lần mở màn này vừa xong. */
    finished: mutation.isSuccess,
    clear: mutation.reset,
  }
}

/** Duyệt một đề xuất tuyến: thứ tự điểm giao của chuyến theo đề xuất đó. Chờ đọc lại chuyến rồi mới xong. */
export function useApproveRouteProposal(tripId: string) {
  return useTripMutation(tripId, (proposalId: string) => approveOrFindApproved(tripId, proposalId), [...stopOrderKeys.writes(tripId), 'approve'])
}

/** Mất câu trả lời thì đọc lại đề xuất: đã duyệt là lệnh đã tới máy chủ, tức duyệt xong; không thì vẫn là lỗi đó. */
async function approveOrFindApproved(tripId: string, proposalId: string): Promise<void> {
  try {
    await approveRouteProposal(proposalId)
  } catch (error) {
    if (!isTransientError(error)) throw error
    const proposals = await fetchRouteProposals(tripId).catch(() => [])
    if (!proposals.some((proposal) => proposal.id === proposalId && proposal.approved)) throw error
  }
}
