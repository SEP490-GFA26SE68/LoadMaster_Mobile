import { fail, failure, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'

import { httpTripReportApi } from './trip-report-http'
import { REPORT_DTO } from '@/test/trip-report-dto'

/* Nguồn backend của báo cáo chuyến: `GET /api/trips/{mã chuyến}/report`. Số nào máy chủ không trả thì là `null`, không phải 0. */

function reports(routes: Routes) {
  const { calls, client } = fakeDriverBackend(routes)
  return { calls, api: httpTripReportApi({ client: () => client }) }
}

const reportOf = (dto: object) => reports({ 'GET /api/trips/TRIP-0041/report': () => ok(dto) }).api.fetchTripReport('TRIP-0041')

describe('httpTripReportApi', () => {
  test('đọc báo cáo theo mã chuyến, mốc giờ là giờ Việt Nam', async () => {
    const { calls, api } = reports({ 'GET /api/trips/TRIP-0041/report': () => ok(REPORT_DTO) })
    const report = await api.fetchTripReport('TRIP-0041')
    expect(calls.map((call) => [call.method, call.path])).toEqual([['GET', '/api/trips/TRIP-0041/report']])
    expect(report).toMatchObject({
      tripCode: 'TRIP-0041',
      tripName: 'Tuyến Biên Hoà',
      vehicleName: 'Hino 500',
      vehiclePlate: '51C-123.45',
      driverName: 'Trần Văn Dũng',
      plannedDeparture: '2026-10-16T00:30:00.000Z',
      completedAt: '2026-10-16T05:00:00.000Z',
      deliveryMinutes: 270,
      cancellation: null,
      loading: { startedAt: '2026-10-15T23:00:00.000Z', completedAt: '2026-10-16T00:10:00.000Z' },
      overrideReason: null,
      packages: { total: 22, staged: 21, loaded: 20, damaged: 1, delivered: 18, returned: 2, withIssue: 3 },
    })
  })

  test('điểm giao xếp theo thứ tự đi, mức hạn lạ là chưa có', async () => {
    const { stops } = await reportOf(REPORT_DTO)
    expect(stops.map((stop) => [stop.number, stop.name, stop.plannedStatus, stop.arrivedOnTime])).toEqual([
      [1, 'Siêu thị Biên Hoà', 'OK', true],
      [2, 'Kho Long Thành', 'MISSED', false],
    ])
    expect(stops[0]).toEqual({
      id: '91',
      number: 1,
      name: 'Siêu thị Biên Hoà',
      address: '12 Phạm Văn Thuận',
      planned: 12,
      unloaded: 12,
      returned: 0,
      issues: 1,
      plannedEta: '2026-10-16T02:00:00.000Z',
      arrivedAt: '2026-10-16T01:55:00.000Z',
      deadline: '2026-10-16T03:00:00.000Z',
      plannedStatus: 'OK',
      arrivedOnTime: true,
      completed: true,
      completedAt: '2026-10-16T02:30:00.000Z',
    })
    const unknown = await reportOf({ ...REPORT_DTO, stops: [{ ...REPORT_DTO.stops[0], plannedStatus: 'NEW_LEVEL', arrivedOnTime: null }] })
    expect(unknown.stops[0]).toMatchObject({ plannedStatus: null, arrivedOnTime: null })
  })

  test('đối chiếu kiện tách Quét QR và Gõ mã; máy chủ cũ chỉ có số bằng nhãn; bước đã bỏ không hiện', async () => {
    expect((await reportOf(REPORT_DTO)).verifications).toEqual([
      { step: 'STAGING', label: 21, qr: 18, code: 3, manual: 0 },
      { step: 'UNLOADING', label: 16, qr: 16, code: 0, manual: 2 },
    ])
    const older = await reportOf({ ...REPORT_DTO, verificationMethods: null, verifications: [{ step: 'LOADING', label: 20, manual: 1 }] })
    expect(older.verifications).toEqual([{ step: 'LOADING', label: 20, qr: null, code: null, manual: 1 }])
  })

  test('xác nhận tay, sự cố và tuyến đã đổi', async () => {
    const report = await reportOf(REPORT_DTO)
    expect(report.manualConfirms).toEqual([
      {
        id: '5',
        step: 'UNLOADING',
        packageCode: 'BH-014',
        stopNumber: 2,
        reason: 'LABEL_DAMAGED',
        note: '',
        status: 'MANUAL_APPROVED',
        requestedBy: 'Trần Văn Dũng',
        requestedAt: '2026-10-16T04:00:00.000Z',
        decidedBy: 'Lê Thị Hoa',
        decidedAt: '2026-10-16T04:05:00.000Z',
        decisionNote: '',
      },
    ])
    expect(report.exceptions).toEqual([
      {
        id: '8',
        type: 'TRAFFIC',
        description: 'Kẹt xe cầu Đồng Nai',
        delayMinutes: 25,
        status: 'RESOLVED',
        stopNumber: 2,
        reportedBy: 'Trần Văn Dũng',
        reportedAt: '2026-10-16T03:00:00.000Z',
        resolvedBy: 'Lê Thị Hoa',
        resolvedAt: '2026-10-16T03:20:00.000Z',
        resolutionNote: '',
      },
    ])
    // Tuyến thiếu số thì bỏ, không điền 0.
    expect(report.reroutes).toEqual([
      { stopNumber: 2, route: 'RING_ROAD', distanceKm: 31.5, durationMinutes: 48, confirmedAt: '2026-10-16T03:10:00.000Z' },
    ])
  })

  test('trạng thái, loại, lý do lạ không làm hỏng màn', async () => {
    const report = await reportOf({
      ...REPORT_DTO,
      manualConfirmations: [{ ...REPORT_DTO.manualConfirmations[0], step: 'PICKUP', status: 'NEW', reason: 'NEW' }],
      exceptions: [{ ...REPORT_DTO.exceptions[0], type: 'NEW', status: 'NEW', delayMinutes: null }],
    })
    expect(report.manualConfirms[0]).toMatchObject({ step: null, status: 'MANUAL_PENDING', reason: null })
    expect(report.exceptions[0]).toMatchObject({ type: 'OTHER', status: 'OPEN', delayMinutes: 0 })
  })

  test('loại tuyến thay thế mà app chưa biết thì bỏ dòng đó', async () => {
    const reroute = { stopNumber: 2, route: 'FERRY', distanceKm: 10, durationMinutes: 20, confirmedAt: '2026-10-16T10:10:00' }
    expect((await reportOf({ ...REPORT_DTO, reroutes: [reroute] })).reroutes).toEqual([])
  })

  test('chuyến huỷ lúc đang vận chuyển mang lý do và số kiện hoàn trả', async () => {
    const report = await reportOf({ ...REPORT_DTO, cancellation: { reason: 'Xe hỏng', fromStatus: 'IN_TRANSIT', returned: 8 } })
    expect(report.cancellation).toEqual({ reason: 'Xe hỏng', inTransit: true, returned: 8 })
    const older = await reportOf({ ...REPORT_DTO, cancellation: { reason: null, fromStatus: null, returned: null } })
    expect(older.cancellation).toEqual({ reason: '', inTransit: false, returned: null })
  })

  test('máy chủ để trống thì là không có, không phải 0', async () => {
    const report = await reportOf({ tripCode: 'TRIP-0041', tripName: null })
    expect(report).toEqual({
      tripCode: 'TRIP-0041',
      tripName: '',
      vehicleName: '',
      vehiclePlate: '',
      driverName: null,
      plannedDeparture: null,
      completedAt: null,
      deliveryMinutes: null,
      cancellation: null,
      loading: null,
      overrideReason: null,
      stops: [],
      packages: null,
      verifications: [],
      manualConfirms: [],
      exceptions: [],
      reroutes: [],
    })
  })

  test('chuyến chưa có báo cáo thì giữ mã của máy chủ', async () => {
    const error = await failure(() =>
      reports({ 'GET /api/trips/TRIP-0041/report': () => fail(409, 'TRIP_REPORT_NOT_AVAILABLE') }).api.fetchTripReport('TRIP-0041'),
    )
    expect(error.code).toBe('TRIP_REPORT_NOT_AVAILABLE')
  })
})
