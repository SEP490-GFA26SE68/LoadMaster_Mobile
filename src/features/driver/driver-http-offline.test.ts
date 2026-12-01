import { memoryFiles } from '@/data/device-files'
import { backend, fail, failure, ok, onTrip, STOP, STOP_KEY, stopOf, TRIP, type Routes } from '@/test/driver-backend'

/*
 * Tài xế mất mạng giữa chuyến: màn vẫn mở bằng lần đọc gần nhất, việc ở điểm giao nằm trên máy rồi gửi đúng thứ tự khi có mạng lại.
 * Chỉ khi máy chủ nhận được việc gửi lại sau (`offlineReplay`).
 */

const REPLAY: Routes = { 'GET /api/driver/capabilities': () => ok({ deliveryProof: true, offlineReplay: true }) }

async function onTheRoad(extra: Routes = {}, files = memoryFiles()) {
  const routes = onTrip({ ...REPLAY, ...extra })
  const device = { online: true, files }
  const source = backend(routes, { id: '15' }, device)
  await source.driver.fetchSupport()
  await source.driver.fetchMyTrips()
  await source.driver.fetchTripScreen('41')
  source.calls.length = 0
  return { ...source, routes }
}

const posts = (calls: readonly { method: string; path: string }[]) => calls.filter(({ method }) => method === 'POST').map(({ path }) => path)

const queue = (driver: ReturnType<typeof backend>['driver']) => {
  if (driver.offline === null) throw new Error('nguồn này không có hàng chờ')
  return driver.offline
}

test('mất mạng: danh sách chuyến và điểm giao mở bằng lần đọc gần nhất, kèm giờ đọc', async () => {
  const { driver, device, calls } = await onTheRoad()
  device.online = false
  const trips = await driver.fetchMyTrips()
  expect(trips.groups.inTransit.map(({ code }) => code)).toEqual(['TRIP-0041'])
  expect(trips.savedAt).toEqual(expect.any(Number))
  const screen = await driver.fetchTripScreen('41')
  expect(stopOf(screen).items).toHaveLength(2)
  expect(screen).toMatchObject({ savedAt: expect.any(Number) })
  // Giờ đến và tuyến chưa từng đọc được thì vẫn thử đọc
  const paths = calls.map(({ path }) => path)
  expect(paths).not.toContain('/api/driver/trips')
  expect(paths).not.toContain('/api/driver/trips/41/current-stop')
})

test('còn mạng thì dữ liệu không mang giờ đọc', async () => {
  const { driver } = await onTheRoad()
  expect((await driver.fetchMyTrips()).savedAt).toBeUndefined()
  expect(await driver.fetchTripScreen('41')).not.toHaveProperty('savedAt')
})

test('mất mạng: đến, dỡ, sự cố nằm trên máy; màn cho thấy việc vừa làm và kiện nào còn chờ gửi', async () => {
  const { driver, device, calls } = await onTheRoad({
    'GET /api/driver/trips/41/current-stop': () => ok({ ...STOP, actualArrival: null }),
  })
  device.online = false
  await driver.arriveAtStop('41', STOP_KEY)
  await driver.confirmUnload('41', { stop: STOP_KEY, method: 'CODE', code: 'dmx-01' })
  await driver.reportDeliveryIssue('41', { stop: STOP_KEY, itemId: '7002', kind: 'damaged', note: 'Móp góc' })
  const screen = stopOf(await driver.fetchTripScreen('41'))
  expect(screen.arrived).toBe(true)
  expect(screen.items).toMatchObject([
    { id: '7001', unloaded: true, queued: true },
    { id: '7002', unloaded: false, issueKind: 'damaged', queued: true },
  ])
  expect(posts(calls)).toEqual([])
  expect(queue(driver).list().map(({ command }) => command.kind)).toEqual(['arrive', 'unload', 'issue'])
})

test('kiện đã dỡ lúc mất mạng thì quét lại là đã dỡ', async () => {
  const { driver, device } = await onTheRoad()
  device.online = false
  await driver.confirmUnload('41', { stop: STOP_KEY, method: 'CODE', code: 'DMX-01' })
  const error = await failure(() => driver.confirmUnload('41', { stop: STOP_KEY, method: 'CODE', code: 'DMX-01' }))
  expect(error.code).toBe('PACKAGE_ALREADY_UNLOADED')
})

test('xác nhận tay lúc mất mạng: kiện chờ duyệt, điểm chưa hoàn tất được', async () => {
  const { driver, device } = await onTheRoad()
  device.online = false
  await driver.confirmUnloadManually('41', { stop: STOP_KEY, itemId: '7002', reason: 'QR_UNREADABLE', note: undefined })
  const screen = stopOf(await driver.fetchTripScreen('41'))
  expect(screen.items[1]).toMatchObject({ unloaded: true, via: 'MANUAL_PENDING', queued: true })
  expect(screen.pendingConfirms).toBe(1)
})

test('hoàn tất điểm lúc mất mạng: màn chờ có mạng để mở điểm kế tiếp', async () => {
  const { driver, device } = await onTheRoad()
  device.online = false
  expect(await driver.completeStop('41', STOP_KEY)).toMatchObject({ queued: true })
  expect(await driver.fetchTripScreen('41')).toMatchObject({ kind: 'queuedStop', stopName: 'Điện máy Xanh Biên Hoà' })
})

test('có mạng lại: gửi đúng thứ tự, mỗi việc mang khoá chống ghi trùng và giờ làm việc', async () => {
  const { driver, device, routes, calls } = await onTheRoad({
    'POST /api/driver/packages/7001/unload': () => ok(null),
    'POST /api/driver/stops/902/complete': () => ok({ tripCompleted: false, nextStopId: 903 }),
  })
  device.online = false
  await driver.confirmUnload('41', { stop: STOP_KEY, method: 'QR', code: 'lm-qr-7001' })
  await driver.completeStop('41', STOP_KEY)
  const [first] = queue(driver).list()

  device.online = true
  routes['GET /api/driver/trips/41/current-stop'] = () => ok({ ...STOP, stopId: 903, stopSequence: 3, stopName: 'Bách Hoá Xanh' })
  expect(await queue(driver).flush()).toEqual({ changedTrips: ['41'], waiting: false })
  expect(posts(calls)).toEqual(['/api/driver/packages/7001/unload', '/api/driver/stops/902/complete'])
  expect(calls[0]).toMatchObject({ body: { method: 'QR' }, headers: { 'Idempotency-Key': first?.id, 'X-Occurred-At': first?.occurredAt } })
  expect(stopOf(await driver.fetchTripScreen('41')).stop.name).toBe('Bách Hoá Xanh')
})

test('còn việc chờ gửi của chuyến thì việc mới xếp sau, không vượt lên trước', async () => {
  const { driver, device, calls } = await onTheRoad()
  device.online = false
  await driver.confirmUnload('41', { stop: STOP_KEY, method: 'CODE', code: 'DMX-01' })
  device.online = true
  await driver.completeStop('41', STOP_KEY)
  expect(posts(calls)).toEqual([])
  expect(queue(driver).list().map(({ command }) => command.kind)).toEqual(['unload', 'complete'])
})

test('mất phản hồi giữa chừng: việc vào hàng chờ với đúng khoá đã gửi', async () => {
  const { driver, calls } = await onTheRoad({
    'POST /api/driver/stops/902/arrive': () => {
      throw new TypeError('Network request failed')
    },
  })
  await driver.arriveAtStop('41', STOP_KEY)
  expect(queue(driver).list()).toMatchObject([{ id: calls[0]?.headers['Idempotency-Key'], command: { kind: 'arrive' } }])
})

test('máy chủ từ chối ngay thì báo lỗi như thường, không vào hàng chờ', async () => {
  const { driver } = await onTheRoad({ 'POST /api/driver/stops/902/complete': () => fail(400, 'INCOMPLETE_STOP_UNLOAD') })
  const error = await failure(() => driver.completeStop('41', STOP_KEY))
  expect(error.code).toBe('STOP_NOT_COMPLETABLE')
  expect(queue(driver).list()).toEqual([])
})

test('mở lại app khi vẫn mất mạng: việc đã làm còn nguyên', async () => {
  const files = memoryFiles()
  const before = await onTheRoad({}, files)
  before.device.online = false
  await before.driver.confirmUnload('41', { stop: STOP_KEY, method: 'CODE', code: 'DMX-01' })

  const again = backend(onTrip(REPLAY), { id: '15' }, { online: false, files })
  expect(await again.driver.fetchSupport()).toEqual({ deliveryProof: true, offlineReplay: true })
  expect(stopOf(await again.driver.fetchTripScreen('41')).items[0]).toMatchObject({ unloaded: true, queued: true })
  expect(queue(again.driver).list()).toHaveLength(1)
})

test('chuyến rời danh sách thì bản sao của nó cũng bỏ', async () => {
  const { driver, desk, routes } = await onTheRoad()
  expect(desk.copies.peek('stop-41')).toBeDefined()
  routes['GET /api/driver/trips'] = () => ok([{ ...TRIP, status: 'DELIVERED' }])
  await driver.fetchMyTrips()
  expect(desk.copies.peek('stop-41')).toBeUndefined()
  expect(queue(driver).enabled()).toBe(true)
})

test('máy chủ cũ: mất mạng vẫn là lỗi mạng, không giữ việc nào trên máy', async () => {
  const lost = () => {
    throw new TypeError('Network request failed')
  }
  const { driver, routes } = await onTheRoad({ 'GET /api/driver/capabilities': () => fail(404) })
  routes['GET /api/driver/trips'] = lost
  routes['POST /api/driver/stops/902/arrive'] = lost
  expect((await failure(() => driver.fetchMyTrips())).code).toBe('NETWORK_ERROR')
  expect((await failure(() => driver.arriveAtStop('41', STOP_KEY))).code).toBe('NETWORK_ERROR')
  expect(queue(driver).list()).toEqual([])
  expect(queue(driver).enabled()).toBe(false)
})
