import type { ServerTripDetail, ServerTripStop } from '../trips-model'
import { applyConfirmedOrder } from './confirmed-order'
import type { StopOrderOutcome } from './stop-order-model'

const stop = (id: string, number: number, patch: Partial<ServerTripStop> = {}): ServerTripStop => ({ id, number, name: `Điểm ${id}`, address: '', status: 'PENDING', ...patch })

const detail = (stops: ServerTripStop[]): ServerTripDetail => ({
  kind: 'server',
  id: 'TRIP-2026-0042',
  name: 'Bình Dương',
  status: 'DRAFT',
  phase: 'planning',
  departureAt: '2026-12-27T01:00:00.000Z',
  vehicleName: 'Xe tải 5 tấn',
  driverName: null,
  depot: null,
  packageCount: 12,
  stops,
})

const outcome = (patch: Partial<StopOrderOutcome> = {}): StopOrderOutcome => ({ orderChanged: true, loadPlansMarkedStale: false, routeAvailable: true, stops: [], notices: [], ...patch })

describe('applyConfirmedOrder', () => {
  it('đặt điểm giao theo thứ tự vừa chốt, đánh số lại và chuyển chuyến sang Đã lập kế hoạch', () => {
    const before = detail([stop('12', 1), stop('27', 2), stop('31', 3)])
    const after = applyConfirmedOrder(
      before,
      outcome({
        stops: [
          { stopId: '31', number: 1, plannedArrival: '2026-12-27T02:00:00.000Z' },
          { stopId: '12', number: 2, plannedArrival: '2026-12-27T03:00:00.000Z' },
          { stopId: '27', number: 3 },
        ],
      }),
    )
    expect(after).toMatchObject({ kind: 'server', status: 'PLANNED', phase: 'planning' })
    expect(after.kind === 'server' ? after.stops.map((item) => [item.id, item.number, item.plannedArrival]) : null).toEqual([
      ['31', 1, '2026-12-27T02:00:00.000Z'],
      ['12', 2, '2026-12-27T03:00:00.000Z'],
      ['27', 3, undefined],
    ])
    // Bản đang giữ không bị sửa tại chỗ
    expect(before.stops.map((item) => item.id)).toEqual(['12', '27', '31'])
  })

  it('không có tuyến thì giờ đến của thứ tự cũ không còn ở điểm nào', () => {
    const after = applyConfirmedOrder(detail([stop('12', 1, { plannedArrival: '2026-12-27T02:00:00.000Z' })]), outcome({ routeAvailable: false, stops: [{ stopId: '12', number: 1 }] }))
    expect(after.kind === 'server' ? Object.keys(after.stops[0] ?? {}) : []).not.toContain('plannedArrival')
  })

  it('máy chủ không trả điểm nào khớp thì giữ nguyên danh sách, chờ lần đọc lại', () => {
    const before = detail([stop('12', 1), stop('27', 2)])
    expect(applyConfirmedOrder(before, outcome({ stops: [{ stopId: '99', number: 1 }] }))).toBe(before)
    expect(applyConfirmedOrder(before, outcome({ stops: [{ stopId: '12', number: 1 }] }))).toBe(before)
  })
})
