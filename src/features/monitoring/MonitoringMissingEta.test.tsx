import { configure, fireEvent, screen } from '@testing-library/react-native'

import type { ApiClient } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetReadNotifications } from '@/features/bell/notification-read'
import { fail, fakeDriverBackend, ok, type Routes } from '@/test/driver-backend'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { LiveTripScreen } from './LiveTripScreen'
import { MonitoringScreen } from './MonitoringScreen'

/*
 * Màn giám sát trên máy chủ giả khi máy chủ chưa có giờ đến: một điểm giờ rỗng nằm giữa các điểm có giờ, và chuyến chỉ giữ thứ tự nên
 * không có tuyến nào. Màn vẫn mở, chỉ bỏ giờ của điểm đó; không 0, không gạch, không màn lỗi.
 */

const mockRoutes: Routes = {}
let mockBackend: { readonly client: ApiClient } | undefined

jest.mock('@/data/config', () => {
  const actual = jest.requireActual<typeof import('@/data/config')>('@/data/config')
  return { ...actual, dataConfig: { ...actual.dataConfig, sources: { ...actual.dataConfig.sources, monitoring: 'http' } } }
})

jest.mock('./monitoring-http', () => {
  const actual = jest.requireActual<typeof import('./monitoring-http')>('./monitoring-http')
  return {
    httpMonitoringApi: () =>
      actual.httpMonitoringApi({
        client: () => {
          if (mockBackend === undefined) throw new Error('chưa dựng máy chủ giả')
          return mockBackend.client
        },
      }),
  }
})

configure({ asyncUtilTimeout: 5000 })

const STOPS = [
  { id: 902, number: 1, name: 'Điện máy Xanh Biên Hoà', lat: 10.95, lng: 106.82 },
  { id: 903, number: 2, name: 'Co.op Thủ Đức', lat: 10.85, lng: 106.77 },
  { id: 904, number: 3, name: 'Big C Đồng Nai', lat: 10.9, lng: 106.85 },
]
const BOARD = {
  trips: [{ tripId: 'TRIP-0041', name: 'TRIP-0041', vehicleName: 'Xe tải 5 tấn · 51C-123.45', driverName: 'Trần Văn Dũng', depot: null, stops: STOPS }],
  userNames: { '15': 'Trần Văn Dũng' },
}
const GPS = { lat: 10.93, lng: 106.81, speedKmh: 40, heading: 90, recordedAt: '2026-10-16T09:40:00', source: 'GPS' }
const MISSING = { stopId: 903, number: 2, eta: null, deadline: '2026-10-16T11:00:00', deadlineStatus: 'AT_RISK' }
const LIVE = {
  tripId: 'TRIP-0041',
  location: GPS,
  stops: [
    { stopId: 902, number: 1, eta: '2026-10-16T10:00:00', deadline: null, deadlineStatus: null },
    MISSING,
    { stopId: 904, number: 3, eta: '2026-10-16T12:00:00', deadline: '2026-10-16T13:00:00', deadlineStatus: 'OK' },
  ],
  alerts: [],
  exceptions: [],
  reroute: null,
  activeRoutePlanId: null,
  routeLegs: [],
  refreshMs: null,
  isMockResult: false,
}
const ESCALATED = {
  id: '7',
  tripId: 'TRIP-0041',
  type: 'TRAFFIC',
  description: 'Kẹt xe cầu Đồng Nai',
  delayMinutes: 20,
  status: 'ESCALATED',
  reportedAt: '2026-10-16T09:30:00',
  escalation: { reason: 'NO_ROUTE', at: '2026-10-16T09:35:00', by: '15' },
}

function serve(live: object) {
  for (const key of Object.keys(mockRoutes)) delete mockRoutes[key]
  Object.assign(mockRoutes, {
    'GET /api/dispatcher/dashboard': () => ok(BOARD),
    'GET /api/trips/monitoring': () => ok([live]),
    'GET /api/trips/TRIP-0041/monitoring': () => ok(live),
  } satisfies Routes)
}

beforeAll(() => {
  mockBackend = fakeDriverBackend(mockRoutes)
})

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetReadNotifications()
})

test('một chuyến: điểm giờ rỗng nằm giữa các điểm có giờ chỉ bỏ giờ, hạn và mức hạn vẫn còn', async () => {
  serve(LIVE)
  await renderOfficeScreen(<LiveTripScreen tripId="TRIP-0041" />)

  expect(await screen.findByLabelText('Điểm 1 · Điện máy Xanh Biên Hoà, Dự kiến đến 10:00 16/10, Không có hạn')).toBeOnTheScreen()
  expect(screen.getByLabelText('Điểm 2 · Co.op Thủ Đức, Chưa có giờ đến dự kiến, Hạn giao 11:00 16/10, Sát hạn')).toBeOnTheScreen()
  expect(screen.getByLabelText('Điểm 3 · Big C Đồng Nai, Dự kiến đến 12:00 16/10, Hạn giao 13:00 16/10, Kịp hạn')).toBeOnTheScreen()
})

test('danh sách chuyến: điểm kế tiếp chưa có giờ thì chỉ còn tên điểm, mức hạn của chuyến vẫn đúng', async () => {
  serve({ ...LIVE, stops: [MISSING, LIVE.stops[2]] })
  await renderOfficeScreen(<MonitoringScreen />)

  const card = await screen.findByRole('button', { name: /^TRIP-0041/ })
  expect(card).toHaveAccessibleName(/Điểm tiếp: điểm 2 · Co\.op Thủ Đức, Sát hạn/)
  expect(card).not.toHaveAccessibleName(/Dự kiến đến/)
})

test('chuyến giữ thứ tự, không có tuyến và chưa có vị trí xe: màn vẫn mở, mọi điểm nói chưa có giờ đến', async () => {
  serve({ ...LIVE, location: null, stops: [], alerts: null })
  await renderOfficeScreen(<LiveTripScreen tripId="TRIP-0041" />)

  for (const stop of STOPS) {
    expect(await screen.findByLabelText(`Điểm ${stop.number} · ${stop.name}, Chưa có giờ đến dự kiến`)).toBeOnTheScreen()
  }
  expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull()
})

test('có vị trí xe mà chưa điểm nào có giờ đến: danh sách không nói sai là xe chưa có vị trí', async () => {
  serve({ ...LIVE, stops: [] })
  await renderOfficeScreen(<MonitoringScreen />)

  const card = await screen.findByRole('button', { name: /^TRIP-0041/ })
  expect(card).toHaveAccessibleName(/Chưa có giờ đến dự kiến/)
  expect(card).not.toHaveAccessibleName(/xe chưa có vị trí/)
  // Không đọc được điểm nào thì chưa biết điểm có hạn hay không
  expect(card).not.toHaveAccessibleName(/Không có hạn/)
})

test('điểm có hạn mà chưa có giờ đến: không so được mức hạn, và không nói sai là không có hạn', async () => {
  serve({ ...LIVE, stops: [{ ...MISSING, deadlineStatus: null }], exceptions: [ESCALATED] })
  await renderOfficeScreen(<MonitoringScreen />, { email: MANAGER_EMAIL })
  expect(await screen.findByRole('button', { name: /^TRIP-0041/ })).not.toHaveAccessibleName(/Không có hạn/)
  expect(screen.queryByText('Không có hạn')).toBeNull()

  await fireEvent.press(await screen.findByRole('button', { name: 'Xem sự cố cần xử lý' }))
  expect(await screen.findByText('Hạn giao 11:00 16/10')).toBeOnTheScreen()
  expect(screen.queryByText('Không có hạn')).toBeNull()
})

test('chuyến có điểm mà không điểm nào có hạn: vẫn nói không có hạn', async () => {
  serve({ ...LIVE, stops: [LIVE.stops[0]] })
  await renderOfficeScreen(<MonitoringScreen />)
  expect(await screen.findByRole('button', { name: /^TRIP-0041/ })).toHaveAccessibleName(/Không có hạn/)
})

test('sự cố của quản lý công ty: điểm chưa có giờ đến vẫn nói hạn giao', async () => {
  serve({ ...LIVE, exceptions: [ESCALATED] })
  await renderOfficeScreen(<MonitoringScreen />, { email: MANAGER_EMAIL })
  await fireEvent.press(await screen.findByRole('button', { name: 'Xem sự cố cần xử lý' }))

  expect(await screen.findByText('Kẹt xe cầu Đồng Nai')).toBeOnTheScreen()
  expect(screen.getByText('Hạn giao 11:00 16/10')).toBeOnTheScreen()
  expect(screen.getByText('Dự kiến đến 12:00 16/10 · Hạn giao 13:00 16/10')).toBeOnTheScreen()
})

describe('tìm tuyến khác khi điểm kế tiếp chưa có toạ độ', () => {
  const refuse = async (errors: Record<string, unknown> | null) => {
    serve({ ...LIVE, exceptions: [{ ...ESCALATED, status: 'OPEN', escalation: null }] })
    mockRoutes['POST /api/trips/TRIP-0041/reroute'] = () => fail(400, 'MISSING_STOP_COORDINATES', errors)
    await renderOfficeScreen(<LiveTripScreen tripId="TRIP-0041" />)
    await fireEvent.press(await screen.findByRole('button', { name: 'Tìm tuyến khác' }))
  }

  test('nói đúng số điểm, không nói về tối ưu tuyến', async () => {
    await refuse({ stopIds: [903] })
    expect(await screen.findByText('Điểm giao số 2 chưa có toạ độ nên chưa tìm được tuyến khác.')).toBeOnTheScreen()
    expect(screen.queryByText(/tối ưu tuyến|\{/)).toBeNull()
  })

  test('máy chủ không nói điểm nào: câu không có số, không in dấu ngoặc của tham số', async () => {
    await refuse(null)
    expect(await screen.findByText('Điểm giao kế tiếp chưa có toạ độ nên chưa tìm được tuyến khác.')).toBeOnTheScreen()
    expect(screen.queryByText(/\{/)).toBeNull()
  })
})
