import type { ServerTripStop, TripDetail } from '../trips-model'
import type { StopOrderOutcome } from './stop-order-model'

/**
 * Chi tiết chuyến ngay sau khi chốt thứ tự, dựng từ chính câu trả lời của máy chủ: màn hiện đúng thứ tự mới cả khi lần đọc lại
 * chưa tới (mạng yếu). Chỉ dùng cho chuyến của máy chủ; kho mẫu nằm trong máy nên đọc lại là có ngay. Câu trả lời không nói về
 * đúng tập điểm đang hiện thì giữ nguyên, chờ lần đọc lại.
 */
export function applyConfirmedOrder(detail: TripDetail, outcome: StopOrderOutcome): TripDetail {
  if (detail.kind !== 'server') return detail
  const byId = new Map(detail.stops.map((stop) => [stop.id, stop]))
  const stops: ServerTripStop[] = []
  for (const confirmed of [...outcome.stops].sort((a, b) => a.number - b.number)) {
    const stop = byId.get(confirmed.stopId)
    if (stop === undefined) return detail
    const { plannedArrival: _previous, ...rest } = stop
    stops.push({ ...rest, number: confirmed.number, ...(confirmed.plannedArrival === undefined ? {} : { plannedArrival: confirmed.plannedArrival }) })
  }
  if (stops.length !== detail.stops.length) return detail
  return { ...detail, status: 'PLANNED', stops }
}
