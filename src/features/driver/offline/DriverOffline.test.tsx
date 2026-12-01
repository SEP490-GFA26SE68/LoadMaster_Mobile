import { onlineManager } from '@tanstack/react-query'
import { act, configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { memoryFiles } from '@/data/device-files'
import type { ApiClient } from '@/data/http'
import { createMockAuth } from '@/features/auth/auth-mock'
import { fail, fakeDriverBackend, ok, onTrip, STOP, STOP_KEY, stopOf, type Routes } from '@/test/driver-backend'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'

import * as driverApi from '../driver-api'
import { MyTripsScreen } from '../MyTripsScreen'
import { TripScreen } from '../TripScreen'
import { createDesk } from './desk'
import { DriverOfflineGate } from './DriverOfflineGate'
import { OfflineSync } from './OfflineSync'

/*
 * Tài xế mất mạng giữa chuyến, trên màn thật: adapter backend và hàng chờ thật, máy chủ và bộ nhớ máy giả. Mạng của máy là `onlineManager`.
 */

const mockRoutes: Routes = {}
let mockClient: ApiClient | undefined
let mockDesk: ReturnType<typeof createDesk> | undefined
/** Mỗi test một tài xế: hàng chờ và bản sao trên máy theo người. */
let mockUser = 15
let calls: { method: string; path: string }[] = []

jest.mock('@/data/config', () => {
  const actual = jest.requireActual<typeof import('@/data/config')>('@/data/config')
  return { ...actual, dataConfig: { ...actual.dataConfig, sources: { ...actual.dataConfig.sources, driver: 'http' } } }
})

jest.mock('../driver-http', () => {
  const actual = jest.requireActual<typeof import('../driver-http')>('../driver-http')
  const built = <T,>(value: T | undefined) => {
    if (value === undefined) throw new Error('chưa dựng máy chủ giả')
    return value
  }
  return { httpDriverApi: () => actual.httpDriverApi({ client: () => built(mockClient), userId: () => String(mockUser), desk: () => built(mockDesk) }) }
})

configure({ asyncUtilTimeout: 5000 })

const REPLAY: Routes = { 'GET /api/driver/capabilities': () => ok({ deliveryProof: false, offlineReplay: true }) }
const NOTICE = /việc chờ gửi lên máy chủ\. Xem việc chờ gửi/

function serve(extra: Routes = {}) {
  for (const key of Object.keys(mockRoutes)) delete mockRoutes[key]
  Object.assign(mockRoutes, onTrip({ ...REPLAY, ...extra }))
  const fake = fakeDriverBackend(mockRoutes)
  mockClient = fake.client
  calls = fake.calls
}

const posts = () => calls.filter(({ method }) => method === 'POST').map(({ path }) => path)
const goOffline = () => act(async () => onlineManager.setOnline(false))
const goOnline = () => act(async () => onlineManager.setOnline(true))
const press = async (name: string | RegExp) => fireEvent.press(await screen.findByRole('button', { name }))
const unloadFirst = () => act(async () => void (await driverApi.confirmUnload('41', { stop: STOP_KEY, method: 'CODE', code: 'DMX-01' })))

async function openStop() {
  const view = await renderApp(
    <>
      <OfflineSync />
      <DriverOfflineGate>
        <TripScreen tripId="41" />
      </DriverOfflineGate>
    </>,
    { auth: createMockAuth() },
  )
  await screen.findByRole('header', { name: 'Điểm 2 / 3' })
  return view
}

beforeAll(() => {
  mockDesk = createDesk({ files: memoryFiles(), userId: () => String(mockUser), online: () => onlineManager.isOnline() })
})

beforeEach(() => {
  mockUser += 1
  clearStored()
  resetNativeMocks()
  serve()
})

afterEach(async () => {
  jest.useRealTimers()
  await goOnline()
})

test('mất mạng ở điểm giao: "Đã đến" ghi trên máy, màn cho thấy ngay; có mạng lại thì tự gửi', async () => {
  serve({
    'GET /api/driver/trips/41/current-stop': () => ok({ ...STOP, actualArrival: null }),
    'POST /api/driver/stops/902/arrive': () => ok(null),
  })
  await openStop()
  await goOffline()
  await press('Đã đến điểm 2')
  expect(await screen.findByRole('button', { name: NOTICE })).toBeOnTheScreen()
  expect(await screen.findByRole('button', { name: 'Hoàn tất điểm giao' })).toBeOnTheScreen()
  expect(posts()).toEqual([])

  mockRoutes['GET /api/driver/trips/41/current-stop'] = () => ok(STOP)
  await goOnline()
  await waitFor(() => expect(posts()).toEqual(['/api/driver/stops/902/arrive']))
  await waitFor(() => expect(screen.queryByRole('button', { name: NOTICE })).toBeNull())
})

test('mở màn lúc mất mạng: bản đọc gần nhất kèm giờ đọc, có ở cả danh sách chuyến', async () => {
  await driverApi.fetchSupport()
  await driverApi.fetchMyTrips()
  await driverApi.fetchTripScreen('41')
  onlineManager.setOnline(false)
  const list = await renderApp(<MyTripsScreen />, { auth: createMockAuth() })
  expect(await screen.findByText('TRIP-0041')).toBeOnTheScreen()
  expect(screen.getByText(/^Dữ liệu đọc lúc/)).toBeOnTheScreen()
  await list.unmount()

  await openStop()
  expect(screen.getByText(/^Dữ liệu đọc lúc/)).toBeOnTheScreen()
})

test('hoàn tất điểm lúc mất mạng: màn nói đã ghi trên máy và chờ mạng để mở điểm kế tiếp', async () => {
  const unloaded = STOP.packages.map((pkg) => ({ ...pkg, unloaded: true, unloadedAt: '2026-10-16T09:20:00' }))
  serve({ 'GET /api/driver/trips/41/current-stop': () => ok({ ...STOP, packages: unloaded }) })
  await openStop()
  await goOffline()
  await press('Hoàn tất điểm giao')
  await press('Hoàn tất')
  expect(await screen.findByText('Đã ghi hoàn tất điểm')).toBeOnTheScreen()
  expect(posts()).toEqual([])
})

test('máy chủ từ chối việc gửi sau: dải đỏ, tài xế gửi lại, hoặc bỏ hẳn sau khi hỏi lại', async () => {
  serve({ 'POST /api/driver/packages/7001/unload': () => fail(409, 'TRIP_LOCKED') })
  await openStop()
  await goOffline()
  await unloadFirst()
  await goOnline()
  await press(/Máy chủ từ chối 1 việc/)
  expect(await screen.findByText('Dỡ kiện DMX-01')).toBeOnTheScreen()
  expect(screen.getByText(/^Bị từ chối:/)).toBeOnTheScreen()

  const before = posts().length
  await press('Gửi lại')
  await waitFor(() => expect(posts().length).toBe(before + 1))
  await press('Bỏ việc này')
  expect(screen.getByText('Bỏ thì việc này không được ghi lên máy chủ.')).toBeOnTheScreen()
  await press('Bỏ hẳn')
  expect(await screen.findByText('Đã gửi hết.')).toBeOnTheScreen()
  expect(stopOf(await driverApi.fetchTripScreen('41')).items[0]).toMatchObject({ unloaded: false })
})

test('máy có mạng mà máy chủ chưa nhận: thử lại sau 30 giây', async () => {
  let broken = true
  serve({ 'POST /api/driver/packages/7001/unload': () => (broken ? { status: 503 } : ok(null)) })
  await openStop()
  await goOffline()
  await unloadFirst()
  jest.useFakeTimers()
  await goOnline()
  await act(async () => void (await jest.advanceTimersByTimeAsync(1000)))
  const tried = posts().length
  expect(tried).toBeGreaterThan(0)
  broken = false
  await act(async () => void (await jest.advanceTimersByTimeAsync(30_000)))
  expect(posts().length).toBe(tried + 1)
  expect(driverApi.driverOffline()?.list()).toEqual([])
})
