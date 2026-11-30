import { fail, failure, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpTripClaimsApi } from './trip-claims-http'

/* Nguồn backend của phiếu xin chuyến còn chờ: đọc `GET /api/trip-claims?status=PENDING`, đổi mã số và mốc giờ. */

const CLAIM = {
  claimId: 71,
  tripId: 41,
  tripCode: 'TRIP-0041',
  tripName: 'Tuyến Biên Hoà',
  departureTime: '2026-10-16T07:30:00.123456',
  originWarehouse: 'Kho Long Bình',
  stopCount: 2,
  driverUserId: 15,
  driverName: 'Trần Văn Dũng',
  driverPhone: '0901 234 567',
  note: 'Em chạy tuyến này quen rồi',
  createdAt: '2026-10-15T20:05:00',
}

function claims(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpTripClaimsApi({ client: () => client }) }
}

describe('httpTripClaimsApi', () => {
  test('chỉ đọc phiếu còn chờ, giữ thứ tự máy chủ trả, mốc giờ là giờ Việt Nam', async () => {
    const { calls, api } = claims({ 'GET /api/trip-claims': () => ok([CLAIM, { ...CLAIM, claimId: 72, tripId: 42, tripCode: 'TRIP-0042' }]) })
    const rows = await api.fetchPendingClaims()
    expect(calls.map((call) => [call.method, call.path, call.query])).toEqual([['GET', '/api/trip-claims', { status: 'PENDING' }]])
    expect(rows.map((row) => row.id)).toEqual(['71', '72'])
    expect(rows[0]).toEqual({
      id: '71',
      tripId: 'TRIP-0041',
      tripName: 'Tuyến Biên Hoà',
      departureAt: '2026-10-16T00:30:00.123Z',
      origin: 'Kho Long Bình',
      stopCount: 2,
      driverName: 'Trần Văn Dũng',
      driverPhone: '0901 234 567',
      note: 'Em chạy tuyến này quen rồi',
      sentAt: '2026-10-15T13:05:00.000Z',
    })
  })

  test('phần máy chủ để trống là null; chuyến chưa có mã thì mở bằng mã số', async () => {
    const { api } = claims({
      'GET /api/trip-claims': () =>
        ok([{ ...CLAIM, tripCode: ' ', tripName: null, departureTime: null, originWarehouse: '  ', driverPhone: '', note: null }]),
    })
    const [row] = await api.fetchPendingClaims()
    expect(row).toMatchObject({ tripId: '41', tripName: null, departureAt: null, origin: null, driverPhone: null, note: null })
  })

  test('không phiếu nào chờ là danh sách rỗng; máy chủ từ chối thì giữ mã lỗi', async () => {
    expect(await claims({ 'GET /api/trip-claims': () => ok(null) }).api.fetchPendingClaims()).toEqual([])
    const error = await failure(() => claims({ 'GET /api/trip-claims': () => fail(403, 'FORBIDDEN') }).api.fetchPendingClaims())
    expect(error.code).toBe('FORBIDDEN')
  })
})
