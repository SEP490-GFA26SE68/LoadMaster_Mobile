import type { ApiClient, RequestOptions } from '@/data/http'
import { fail, failure, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { CONFIRM_TIMEOUT_MS, httpStopOrderApi, ROUTE_JOB_POLL_MS, ROUTE_JOB_TIMEOUT_MS } from './stop-order-http'
import type { RouteJobStatus } from './stop-order-model'

/* Nguồn backend của thứ tự điểm giao: chốt bằng mã số của mọi điểm, tuyến và giờ đến là phần có thì hiện. */

const CONFIRM = 'POST /api/trips/14/confirm-stop-order'
const ACTIVE = 'GET /api/trips/TRIP-0014/route-plans/active'
const PLANS = 'GET /api/trips/TRIP-0014/route-plans'
const JOB = 'GET /api/trips/route-optimization-jobs/job-1'

const CONFIRMED = {
  tripId: 14,
  status: 'PLANNED',
  orderChanged: true,
  loadPlansMarkedStale: false,
  routeAvailable: true,
  stops: [
    { stopId: 103, stopSequence: 1, plannedArrival: '2026-12-26T09:15:00' },
    { stopId: 101, stopSequence: 2, plannedArrival: '2026-12-26T10:40:00' },
    { stopId: 102, stopSequence: 3, plannedArrival: null },
  ],
  warnings: [],
}

const PLAN = {
  id: 501,
  tripId: 14,
  totalDistanceMeters: 48_600,
  totalDurationSeconds: 5_430,
  isActive: false,
  runId: 'run-2',
  candidateLabel: 'A',
  objective: 'SHORTEST',
  approved: false,
  orderedStops: [101, 102, 103],
  deadlineMissedCount: 1,
}

type Options = Omit<Parameters<typeof httpStopOrderApi>[0] & object, 'client'>

function source(routes: Routes, options: Options = {}) {
  const { calls, client } = fakeDriverBackend({ 'GET /api/trips': () => ok([{ id: 14, tripCode: 'TRIP-0014' }]), ...routes })
  return { calls, api: httpStopOrderApi({ client: () => client, ...options }) }
}

describe('chốt thứ tự điểm giao', () => {
  test('gửi mã số của mọi điểm theo đúng thứ tự giao; giờ đến đọc theo giờ Việt Nam, điểm chưa có giờ thì vắng', async () => {
    const { calls, api } = source({ [CONFIRM]: () => ok(CONFIRMED) })
    const outcome = await api.confirmStopOrder('TRIP-0014', ['103', '101', '102'])
    expect(calls.filter((call) => call.method === 'POST').map((call) => [call.path, call.body])).toEqual([
      ['/api/trips/14/confirm-stop-order', { stopIds: [103, 101, 102] }],
    ])
    expect(outcome).toEqual({
      orderChanged: true,
      loadPlansMarkedStale: false,
      routeAvailable: true,
      stops: [
        { stopId: '103', number: 1, plannedArrival: '2026-12-26T02:15:00.000Z' },
        { stopId: '101', number: 2, plannedArrival: '2026-12-26T03:40:00.000Z' },
        { stopId: '102', number: 3 },
      ],
      notices: [],
    })
  })

  test('chưa tính được tuyến vẫn là chốt xong; mã cảnh báo app chưa biết gộp thành một mã chung', async () => {
    const { api } = source({
      [CONFIRM]: () =>
        ok({ ...CONFIRMED, routeAvailable: false, warnings: ['MISSING_STOP_COORDINATES', 'MA_MOI', 'MA_MOI_NUA', 'MISSING_STOP_COORDINATES'] }),
    })
    const outcome = await api.confirmStopOrder('TRIP-0014', ['103', '101', '102'])
    expect(outcome.routeAvailable).toBe(false)
    expect(outcome.notices).toEqual(['MISSING_STOP_COORDINATES', 'OTHER'])
  })

  test('chờ máy chủ tối đa 30 giây', async () => {
    const sent: (RequestOptions | undefined)[] = []
    const client = {
      get: async () => [{ id: 14, tripCode: 'TRIP-0014' }],
      post: async (_path: string, options?: RequestOptions) => {
        sent.push(options)
        return CONFIRMED
      },
    } as unknown as ApiClient
    await httpStopOrderApi({ client: () => client }).confirmStopOrder('TRIP-0014', ['103', '101', '102'])
    expect(CONFIRM_TIMEOUT_MS).toBe(30_000)
    expect(sent.map((options) => options?.timeoutMs)).toEqual([30_000])
  })

  test('máy chủ từ chối thì giữ đúng mã', async () => {
    const codeOf = async (status: number, code: string | null) =>
      (await failure(() => source({ [CONFIRM]: () => fail(status, code) }).api.confirmStopOrder('TRIP-0014', ['101']))).code
    expect(await codeOf(400, 'STOP_ORDER_INVALID')).toBe('STOP_ORDER_INVALID')
    expect(await codeOf(409, 'TRIP_NOT_EDITABLE')).toBe('TRIP_NOT_EDITABLE')
    expect(await codeOf(404, null)).toBe('TRIP_NOT_FOUND')
  })
})

describe('tuyến đang dùng', () => {
  test('chuyến chưa có tuyến là chuyện bình thường: null, không phải lỗi', async () => {
    expect(await source({ [ACTIVE]: () => fail(404, 'ROUTE_PLAN_NOT_FOUND') }).api.fetchActiveRoute('TRIP-0014')).toBeNull()
  })

  test('lỗi khác thì báo ra, kể cả 404 của chuyến', async () => {
    const codeOf = async (status: number, code: string | null) =>
      (await failure(() => source({ [ACTIVE]: () => fail(status, code) }).api.fetchActiveRoute('TRIP-0014'))).code
    expect(await codeOf(404, 'TRIP_NOT_FOUND')).toBe('TRIP_NOT_FOUND')
    expect(await codeOf(500, null)).toBe('SERVER_ERROR')
  })

  test('đổi mét sang km, giây sang phút; số máy chủ để trống thì vắng, không thành 0', async () => {
    const figures = (dto: object) => source({ [ACTIVE]: () => ok({ id: 9, legs: [], ...dto }) }).api.fetchActiveRoute('TRIP-0014')
    expect(await figures({ totalDistanceMeters: 48_600, totalDurationSeconds: 5_430 })).toEqual({ distanceKm: 48.6, totalMinutes: 91 })
    expect(await figures({ totalDistanceMeters: null, totalDurationSeconds: null })).toEqual({})
  })
})

describe('tối ưu tuyến', () => {
  test('gửi một yêu cầu rồi hỏi tới khi xong, báo lúc trạng thái đổi', async () => {
    const replies = ['PENDING', 'RUNNING', 'RETRY', 'RETRY', 'RUNNING', 'COMPLETED']
    const seen: RouteJobStatus[] = []
    const waits: number[] = []
    const { calls, api } = source(
      { 'POST /api/trips/14/optimize-route': () => ok({ jobUuid: 'job-1', status: 'PENDING' }), [JOB]: () => ok({ jobUuid: 'job-1', status: replies.shift() }) },
      { wait: async (ms) => void waits.push(ms) },
    )
    await api.optimizeRoute('TRIP-0014', (status) => seen.push(status))
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1)
    expect(calls.filter((call) => call.path.endsWith('/job-1'))).toHaveLength(6)
    expect(seen).toEqual(['WAITING', 'RETRY', 'WAITING'])
    expect(waits).toEqual(Array(5).fill(ROUTE_JOB_POLL_MS))
  })

  test('máy chủ bỏ yêu cầu thì báo đúng lý do của nó', async () => {
    const { api } = source({
      'POST /api/trips/14/optimize-route': () => ok({ jobUuid: 'job-1' }),
      [JOB]: () => ok({ status: 'FAILED', failureCode: 'MISSING_STOP_COORDINATES' }),
    })
    expect((await failure(() => api.optimizeRoute('TRIP-0014'))).code).toBe('ROUTE_STOPS_UNLOCATED')
  })

  test.each(['GOONG_UNAVAILABLE', 'INTERNAL_ERROR', undefined])('lần tối ưu bị bỏ vì %s: một câu chung, không hiện mã thô', async (failureCode) => {
    const { api } = source({
      'POST /api/trips/14/optimize-route': () => ok({ jobUuid: 'job-1' }),
      [JOB]: () => ok({ status: 'FAILED', failureCode }),
    })
    expect((await failure(() => api.optimizeRoute('TRIP-0014'))).code).toBe('ROUTE_OPTIMIZATION_FAILED')
  })

  test('lệnh tối ưu bị từ chối ngay vì thiếu toạ độ: cùng mã với lần chạy bị bỏ', async () => {
    const { api } = source({ 'POST /api/trips/14/optimize-route': () => fail(400, 'MISSING_STOP_COORDINATES') })
    expect((await failure(() => api.optimizeRoute('TRIP-0014'))).code).toBe('ROUTE_STOPS_UNLOCATED')
  })

  test('mất mạng một lúc giữa chừng không bỏ yêu cầu; quá giờ thì hỏi thêm một lần rồi mới thôi', async () => {
    let clock = 0
    const replies: (() => ReturnType<typeof ok>)[] = [() => fail(503), () => ok({ status: 'RUNNING' }), () => ok({ status: 'RUNNING' })]
    const { calls, api } = source(
      { 'POST /api/trips/14/optimize-route': () => ok({ jobUuid: 'job-1' }), [JOB]: () => (replies.shift() ?? (() => ok({ status: 'RUNNING' })))() },
      { now: () => clock, wait: async () => void (clock += ROUTE_JOB_TIMEOUT_MS / 2) },
    )
    expect((await failure(() => api.optimizeRoute('TRIP-0014'))).code).toBe('TIMEOUT')
    expect(calls.filter((call) => call.path.endsWith('/job-1'))).toHaveLength(3)
  })
})

describe('đề xuất tuyến', () => {
  test('chỉ lấy bản có nhãn A · B · C; bản không nhãn là tuyến tính cho thứ tự đã chốt', async () => {
    const { api } = source({
      [PLANS]: () =>
        ok([
          { ...PLAN, id: 510, candidateLabel: null, runId: null, isActive: true },
          { ...PLAN, id: 503, candidateLabel: 'C', objective: 'MOI_CO', orderedStops: [103, 101, 102], totalDistanceMeters: null, deadlineMissedCount: null },
          { ...PLAN, approved: true },
        ]),
    })
    expect(await api.fetchRouteProposals('TRIP-0014')).toEqual([
      { id: '503', runId: 'run-2', label: 'C', objective: null, stopIds: ['103', '101', '102'], totalMinutes: 91, approved: false },
      {
        id: '501',
        runId: 'run-2',
        label: 'A',
        objective: 'SHORTEST',
        stopIds: ['101', '102', '103'],
        distanceKm: 48.6,
        totalMinutes: 91,
        lateStopCount: 1,
        approved: true,
      },
    ])
  })

  test('chuyến không còn tuyến nào đang dùng thì không đề xuất nào là "Đã duyệt"', async () => {
    const { api } = source({ [PLANS]: () => ok([{ ...PLAN, approved: true, isActive: false }]) })
    expect((await api.fetchRouteProposals('TRIP-0014')).map((row) => row.approved)).toEqual([false])
  })

  test('duyệt bằng mã của đề xuất', async () => {
    const { calls, api } = source({ 'POST /api/route-plans/503/approve': () => ok({ orderedStops: [103, 101, 102] }) })
    await api.approveRouteProposal('503')
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual(['POST /api/route-plans/503/approve'])
  })
})

test('phương án xếp hàng của chuyến: còn cái dùng được, mọi cái đã lỗi thời, hay chưa có cái nào', async () => {
  const state = (data: unknown) => source({ 'GET /api/trips/14/load-plans': () => ok(data) }).api.fetchLoadPlanState('TRIP-0014')
  expect(await state({ approvedPlanId: null, plans: [{ id: 1, stale: true }, { id: 2, stale: false }] })).toBe('live')
  expect(await state({ approvedPlanId: 1, plans: [{ id: 1, stale: true }] })).toBe('stale')
  expect(await state({ approvedPlanId: null, plans: [] })).toBe('none')
  expect(await state({ approvedPlanId: null, plans: null })).toBe('none')
})
