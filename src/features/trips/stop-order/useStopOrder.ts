import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { isTransientError } from '@/data/http'
import { useCan } from '@/features/auth/AuthProvider'
import { dataErrorMessage, useT, type TFunction } from '@/lib/i18n'

import { mergeDraft, moveStop, sameOrder } from '../stop-order-draft'
import type { TripDetail } from '../trips-model'
import { mayHaveLivePlan, type LoadPlanState, type StopOrderNotice, type StopOrderOutcome } from './stop-order-model'
import {
  isWritingStopOrder,
  useConfirmStopOrder,
  useLoadPlanState,
  useOptimizeRoute,
  useWritingStopOrder,
  type ConfirmInput,
} from './useStopOrderQueries'

/** Kết quả của lần gửi vừa xong, để màn nói đúng việc đã xảy ra. */
export type StopOrderResult =
  | { readonly kind: 'saved'; readonly count: number; readonly plansStale: boolean }
  | { readonly kind: 'recalculated'; readonly plansStale: boolean }
  | { readonly kind: 'stillNoRoute'; readonly plansStale: boolean }

const NO_NOTICES: readonly StopOrderNotice[] = []

export type StopOrder = ReturnType<typeof useStopOrder>

/**
 * Thứ tự điểm giao đang hiện ở Chi tiết chuyến: thứ tự đã lưu, bản đang sắp dở và lần gửi vừa rồi. Sắp chỉ đổi bản ở màn; chỉ nút chốt
 * mới ghi. Điều phối viên sửa được khi chuyến còn Nháp hoặc Đã lập kế hoạch, người khác chỉ xem. Lỗi thì giữ nguyên bản đang sắp.
 */
export function useStopOrder(tripId: string, detail: TripDetail | undefined) {
  const t = useT()
  const can = useCan()
  const client = useQueryClient()
  const [draft, setDraft] = useState<readonly string[] | null>(null)
  const [moved, setMoved] = useState<{ readonly id: string; readonly number: number } | null>(null)
  // Phương án xếp hàng lúc hỏi: tờ giữ nguyên lời trong lúc chuyến đang được đọc lại; `null` là không hỏi
  const [asked, setAsked] = useState<LoadPlanState | null>(null)
  const confirm = useConfirmStopOrder(tripId)
  const optimize = useOptimizeRoute(tripId)
  const busy = useWritingStopOrder(tripId)

  const stops = savedStops(detail)
  const savedIds = stops.map((stop) => stop.id)
  const ids = mergeDraft(draft, savedIds)
  const changed = !sameOrder(ids, savedIds)
  const planning = detail?.status === 'DRAFT' || detail?.status === 'PLANNED'
  const confirmed = detail !== undefined && detail.status !== 'DRAFT'
  const editable = planning && can('trips.edit') && can('routes.optimize')
  const sent = confirm.variables
  // Hết giờ chờ hay mất mạng mà đọc lại thấy chuyến đã lập kế hoạch theo đúng thứ tự vừa gửi: lệnh đã tới máy chủ, không phải lỗi
  const savedAnyway =
    sent !== undefined && !sent.recalculate && detail?.status === 'PLANNED' && isTransientError(confirm.error) && sameOrder(sent.stopIds, savedIds)
  const plans = useLoadPlanState(tripId, editable && (changed || savedAnyway))

  // Vừa chốt xong, vừa dời về đúng chỗ cũ, hay chuyến đã sang kho: không còn gì đang sắp dở
  if (draft !== null && (!editable || !changed)) {
    setDraft(null)
    setMoved(null)
  }

  const send = (input: ConfirmInput) => {
    if (isWritingStopOrder(client, tripId)) return
    confirm.mutate(input, { onSettled: () => setAsked(null) })
  }
  const forget = () => {
    if (!confirm.isIdle) confirm.reset()
  }
  const drop = () => {
    setDraft(null)
    setMoved(null)
  }
  const nameOf = (id: string) => stops.find((stop) => stop.id === id)?.name ?? id
  const confirming = confirm.isPending && sent?.recalculate !== true

  return {
    tripId,
    /** Chuyến còn Nháp hoặc Đã lập kế hoạch: thứ tự còn đổi được, dù người xem có quyền hay không. */
    planning,
    editable,
    /** Thứ tự đã chốt ít nhất một lần; có tuyến hay không là chuyện khác. */
    confirmed,
    /** Đang sắp dở: thứ tự trên màn khác thứ tự đã lưu. */
    changed,
    ids,
    savedIds,
    nameOf,
    /** Đang gửi lệnh chốt hoặc duyệt tuyến: chưa sắp tiếp được. */
    busy,
    /** Đang chốt thứ tự. */
    confirming,
    /** Đang gửi lại thứ tự đã lưu để có giờ đến. */
    recalculating: confirm.isPending && !confirming,
    /** Có việc chốt để làm: chưa chốt lần nào, hoặc đang sắp dở. */
    confirmable: editable && stops.length > 0 && (!confirmed || changed || confirming),
    /** Lần tối ưu tuyến của chuyến, chạy độc lập với việc chốt. */
    optimize,
    moved: moved === null || !changed ? null : { name: nameOf(moved.id), number: moved.number },
    asking: asked !== null,
    /** Hỏi khi chắc chuyến còn phương án xếp hàng dùng được; `false` là chưa đọc được nên chỉ nói "nếu có". */
    surelyLosesPlans: asked === 'live',
    result: savedAnyway
      ? ({ kind: 'saved', count: sent.stopIds.length, plansStale: staledUnheard(sent, plans) } as const)
      : resultOf(sent, confirm.data),
    error: confirm.error === null || savedAnyway ? null : confirmError(confirm.error, detail?.status, t),
    /** Lý do chưa có tuyến máy chủ vừa nói; mở lại màn thì không còn. */
    notices: confirm.data?.notices ?? NO_NOTICES,
    move: (id: string, delta: -1 | 1) => {
      const next = moveStop(ids, id, delta)
      if (busy || sameOrder(next, ids)) return
      forget()
      setDraft(next)
      setMoved({ id, number: next.indexOf(id) + 1 })
    },
    /** Trả về thứ tự đang lưu. */
    undo: () => {
      forget()
      drop()
    },
    /** Bỏ bản đang sắp vì thứ tự vừa đổi theo cách khác (duyệt tuyến, tối ưu tuyến ở kho mẫu). */
    drop,
    /** Chốt thứ tự đang hiện; thứ tự đổi mà còn phương án xếp hàng dùng được thì hỏi trước. */
    submit: () => (changed && mayHaveLivePlan(plans) ? setAsked(plans) : send({ stopIds: ids, recalculate: false, reorders: changed, plans })),
    confirmChange: () => send({ stopIds: ids, recalculate: false, reorders: changed, plans }),
    cancelChange: () => setAsked(null),
    recalculate: () => send({ stopIds: savedIds, recalculate: true, reorders: false, plans }),
    dismiss: forget,
  }
}

function savedStops(detail: TripDetail | undefined): readonly { readonly id: string; readonly name: string }[] {
  if (detail === undefined) return []
  return detail.kind === 'full' ? detail.trip.stops : detail.stops
}

/**
 * Lệnh đã lưu mà mất câu trả lời nên không có cờ của máy chủ: chỉ nói phương án lỗi thời khi biết chắc. Lúc bấm còn phương án dùng được mà
 * đọc lại không thấy cái nào dùng được, hoặc lúc bấm chưa đọc được mà đọc lại thấy mọi cái đã lỗi thời. Không biết cả hai lần thì không nói.
 */
function staledUnheard(sent: ConfirmInput, now: LoadPlanState): boolean {
  if (!sent.reorders) return false
  return sent.plans === 'live' ? now !== 'live' : sent.plans === 'unknown' && now === 'stale'
}

function resultOf(sent: ConfirmInput | undefined, outcome: StopOrderOutcome | undefined): StopOrderResult | null {
  if (sent === undefined || outcome === undefined) return null
  // Đọc riêng cờ này: gửi lại đúng thứ tự cũ vẫn có thể làm phương án lỗi thời khi xe hay tập kiện đã khác
  const plansStale = outcome.loadPlansMarkedStale
  if (sent.recalculate) return { kind: outcome.routeAvailable ? 'recalculated' : 'stillNoRoute', plansStale }
  return { kind: 'saved', count: sent.stopIds.length, plansStale }
}

/**
 * Chuyến đọc lại đã huỷ hay đã sang kho thì nói tình trạng đó, không mời thử lại. Điểm giao của chuyến đổi trong lúc đang sắp thì nói rõ
 * việc cần làm; lỗi khác dùng câu chung của mã lỗi.
 */
function confirmError(error: unknown, status: TripDetail['status'] | undefined, t: TFunction): string {
  if (status === 'CANCELLED') return t('stopOrder.cancelled')
  if (status !== undefined && status !== 'DRAFT' && status !== 'PLANNED' && isTransientError(error)) return t('stopOrder.locked')
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null
  return code === 'STOP_ORDER_INVALID' ? t('stopOrder.invalid') : dataErrorMessage(error, t)
}
