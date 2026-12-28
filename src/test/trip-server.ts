import { act, waitFor } from '@testing-library/react-native'

import { ApiError, type ApiClient } from '@/data/http'

import { fail, fakeDriverBackend, ok, type Reply, type Routes } from './driver-backend'

/**
 * Máy chủ giả giữ một chuyến ba điểm (`TRIP-0014`, mã số 14) cho test màn của khối thứ tự điểm giao: chốt thứ tự, tối ưu tuyến và duyệt
 * tuyến đổi chính chuyến đó như máy chủ thật, nên lần đọc lại sau mỗi lệnh ghi trả về trạng thái mới. Test sửa thẳng `state` để dựng
 * tình huống (chuyến vừa khoá, bản đồ hỏng, điểm thiếu toạ độ).
 */
export const TRIP_CODE = 'TRIP-0014'
export const STOP_NAMES: Readonly<Record<number, string>> = { 101: 'Siêu thị Thủ Đức', 102: 'Kho Dĩ An', 103: 'Cửa hàng Biên Hoà', 104: 'Chợ Tân An' }

type FakeProposal = { id: number; label: string; objective: string; order: number[]; approved: boolean; runId: string }

export type TripServerState = {
  status: 'DRAFT' | 'PLANNED' | 'LOADING' | 'CANCELLED'
  order: number[]
  /** Chuyến có tuyến đang dùng: có quãng đường và giờ đến từng điểm. */
  route: boolean
  /** Dịch vụ bản đồ: `down` thì chốt thứ tự vẫn được nhưng không tính được tuyến, tối ưu tuyến hỏng. */
  maps: 'up' | 'down'
  /** Điểm chưa có toạ độ. */
  withoutCoordinates: number[]
  /** Phương án xếp hàng của chuyến: `true` là đã lỗi thời. */
  loadPlansStale: boolean[]
  /** Xe hay tập kiện của chuyến đã khác lúc xếp hàng: lần chốt kế tiếp làm phương án lỗi thời dù thứ tự không đổi. */
  cargoChanged: boolean
  proposals: FakeProposal[]
  /** Thứ tự của ba đề xuất mà lần tối ưu kế tiếp sinh ra. */
  nextProposals: number[][]
  /** Trả lời thay cho lần chốt kế tiếp: từ chối kèm mã, hết giờ chờ (`lost`), hay đã lưu mà câu trả lời không về (`replyLost`). */
  nextConfirm: { status: number; code: string } | 'lost' | 'replyLost' | null
  /** Như trên cho lần duyệt tuyến kế tiếp. */
  nextApprove: 'lost' | 'replyLost' | null
  /** Việc người khác làm ngay sau lần ghi kế tiếp, trước khi máy đọc lại chuyến (huỷ chuyến, kho bắt đầu soạn, xếp hàng lại). */
  afterWrite: (() => void) | null
}

const ARRIVALS = ['2026-12-26T08:30:00', '2026-12-26T09:45:00', '2026-12-26T11:05:00', '2026-12-26T12:20:00']

export function tripServer(patch: Partial<TripServerState> = {}) {
  const state: TripServerState = {
    status: 'DRAFT',
    order: [101, 102, 103],
    route: false,
    maps: 'up',
    withoutCoordinates: [],
    loadPlansStale: [],
    cargoChanged: false,
    proposals: [],
    nextProposals: [],
    nextConfirm: null,
    nextApprove: null,
    afterWrite: null,
    ...patch,
  }
  const canRoute = () => state.maps === 'up' && state.withoutCoordinates.length === 0
  const markStale = () => {
    const live = state.loadPlansStale.some((stale) => !stale)
    state.loadPlansStale = state.loadPlansStale.map(() => true)
    return live
  }

  function detail(): Reply {
    const { status, order, route, withoutCoordinates } = state
    return ok({
      trip: {
        id: 14,
        tripCode: TRIP_CODE,
        tripName: 'Tuyến Bình Dương – Biên Hoà',
        vehicleName: 'Xe tải 5 tấn',
        licensePlate: '51C-123.45',
        driverName: 'Đặng Hoài Nam',
        departureTime: '2026-12-26T07:30:00',
        originName: 'Kho Long Bình',
        originAddress: 'KCN Long Bình, Biên Hoà',
        originLatitude: 10.93,
        originLongitude: 106.88,
        status,
        stopCount: order.length,
        packageCount: 24,
        hasActiveRoutePlan: route,
      },
      stops: order.map((id, index) => ({
        id,
        deliveryRequirementId: 900 + id,
        stopSequence: index + 1,
        stopName: STOP_NAMES[id],
        address: `Địa chỉ ${id}`,
        ...(withoutCoordinates.includes(id) ? {} : { latitude: 10.9 + id / 10_000, longitude: 106.7 + id / 10_000 }),
        status: 'PENDING',
        plannedArrival: route ? ARRIVALS[index] : null,
        actualArrival: null,
        deadline: '2026-12-26T16:00:00',
      })),
    })
  }

  function confirm(stopIds: readonly number[]): Reply {
    if (state.status === 'LOADING' || state.status === 'CANCELLED') return fail(409, 'TRIP_NOT_EDITABLE')
    if (stopIds.length !== state.order.length || !stopIds.every((id) => state.order.includes(id))) return fail(400, 'STOP_ORDER_INVALID')
    const orderChanged = stopIds.some((id, index) => id !== state.order[index])
    const loadPlansMarkedStale = (orderChanged || state.cargoChanged) && markStale()
    state.order = [...stopIds]
    state.status = 'PLANNED'
    state.route = canRoute()
    return ok({
      tripId: 14,
      status: 'PLANNED',
      orderChanged,
      loadPlansMarkedStale,
      routeAvailable: state.route,
      stops: state.order.map((stopId, index) => ({ stopId, stopSequence: index + 1, plannedArrival: state.route ? ARRIVALS[index] : null })),
      warnings: [...(state.withoutCoordinates.length > 0 ? ['MISSING_STOP_COORDINATES'] : []), ...(state.maps === 'down' ? ['ROUTE_SERVICE_UNAVAILABLE'] : [])],
    })
  }

  function optimize(): Reply {
    if (state.maps === 'down') return ok({ jobUuid: 'job-1', status: 'FAILED', failureCode: 'GOONG_UNAVAILABLE' })
    const runId = `run-${state.proposals.length / 3 + 1}`
    const orders = state.nextProposals.length > 0 ? state.nextProposals : [state.order, state.order, state.order]
    const added = orders.map((order, index) => ({
      id: 500 + state.proposals.length + index + 1,
      label: 'ABC'.charAt(index),
      objective: ['SHORTEST', 'AVOID_CONGESTION', 'DEADLINE_FIRST'][index] ?? 'SHORTEST',
      order: [...order],
      approved: false,
      runId,
    }))
    state.proposals = [...added, ...state.proposals]
    return ok({ jobUuid: 'job-1', status: 'COMPLETED' })
  }

  function approve(id: number): Reply {
    const chosen = state.proposals.find((proposal) => proposal.id === id)
    if (chosen === undefined) return fail(404, 'ROUTE_PLAN_NOT_FOUND')
    state.proposals = state.proposals.map((proposal) => ({ ...proposal, approved: proposal.id === id }))
    markStale()
    state.order = [...chosen.order]
    state.status = 'PLANNED'
    state.route = true
    return ok(plan(chosen))
  }

  const plan = (proposal: FakeProposal) => ({
    id: proposal.id,
    tripId: 14,
    totalDistanceMeters: 48_600,
    totalDurationSeconds: 5_400,
    isActive: proposal.approved,
    runId: proposal.runId,
    candidateLabel: proposal.label,
    objective: proposal.objective,
    approved: proposal.approved,
    orderedStops: proposal.order,
    deadlineMissedCount: proposal.label === 'A' ? 1 : 0,
  })

  const routes: Routes = {
    'GET /api/trips': () => ok([{ id: 14, tripCode: TRIP_CODE }]),
    'GET /api/trips/14/detail': detail,
    [`GET /api/trips/${TRIP_CODE}/route-plans/active`]: () =>
      state.route ? ok({ id: 1, tripId: 14, totalDistanceMeters: 48_600, totalDurationSeconds: 5_400, isActive: true, orderedStops: state.order }) : fail(404, 'ROUTE_PLAN_NOT_FOUND'),
    [`GET /api/trips/${TRIP_CODE}/route-plans`]: () => ok(state.proposals.map(plan)),
    'GET /api/trips/14/load-plans': () => ok({ tripId: 14, approvedPlanId: null, plans: state.loadPlansStale.map((stale, index) => ({ id: index + 1, stale })) }),
    'POST /api/trips/14/confirm-stop-order': ({ body }) => {
      const refused = state.nextConfirm
      state.nextConfirm = null
      if (refused !== null && typeof refused === 'object') return fail(refused.status, refused.code)
      return confirm((body as { stopIds: number[] }).stopIds)
    },
    'POST /api/trips/14/optimize-route': () => ok({ jobUuid: 'job-1', status: 'PENDING' }),
    'GET /api/trips/route-optimization-jobs/job-1': optimize,
  }
  for (const id of [501, 502, 503, 504, 505, 506]) routes[`POST /api/route-plans/${id}/approve`] = () => approve(id)

  const { calls, client } = fakeDriverBackend(routes)
  const settled = () => {
    const after = state.afterWrite
    state.afterWrite = null
    after?.()
  }
  /** Hết giờ chờ xảy ra ở máy chứ không ở máy chủ: lệnh không tới nơi, hoặc tới rồi mà câu trả lời không về kịp. */
  const timedClient: ApiClient = {
    ...client,
    post: async <T>(path: string, options?: Parameters<ApiClient['post']>[1]): Promise<T> => {
      const confirming = path.endsWith('/confirm-stop-order')
      if (!confirming && !path.endsWith('/approve')) return client.post<T>(path, options)
      const lost = confirming ? state.nextConfirm : state.nextApprove
      if (lost !== 'lost' && lost !== 'replyLost') return client.post<T>(path, options).finally(settled)
      if (confirming) state.nextConfirm = null
      else state.nextApprove = null
      if (lost === 'replyLost') await client.post<T>(path, options)
      else calls.push({ method: 'POST', path, query: {}, body: options?.body, headers: {} })
      settled()
      throw new ApiError('TIMEOUT')
    },
  }
  return {
    state,
    routes,
    calls,
    client: timedClient,
    /** Thân của mọi lần gửi chốt thứ tự, theo thứ tự gửi. */
    confirmed: () => calls.filter((call) => call.path.endsWith('/confirm-stop-order')).map((call) => (call.body as { stopIds: number[] }).stopIds),
    posts: (suffix: string) => calls.filter((call) => call.method === 'POST' && call.path.endsWith(suffix)).length,
  }
}

export type TripServer = ReturnType<typeof tripServer>

/**
 * Chờ màn đọc xong danh sách phương án xếp hàng (lần thứ `times`) trước khi bấm chốt hay duyệt: chưa đọc được thì màn hỏi trước cho chắc.
 * Câu trả lời còn đi qua lớp mạng và một lượt hẹn giờ của TanStack Query rồi màn mới vẽ lại, nên chờ thêm vài lượt.
 */
export async function livePlanRead(server: TripServer, times = 1): Promise<void> {
  await waitFor(() => {
    if (server.calls.filter((call) => call.path.endsWith('/load-plans')).length < times) throw new Error('chưa đọc danh sách phương án')
  })
  for (let turn = 0; turn < 5; turn += 1) await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)) })
}
