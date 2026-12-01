import { memoryFiles } from '@/data/device-files'
import { backend, ok, onTrip, STOP_KEY, stopOf, type Routes } from '@/test/driver-backend'

/*
 * Review 2 (BM04) — F-14, phía app (TC-F14-M07): dỡ kiện lúc mất mạng nằm trong hàng chờ trên máy, rồi gửi đúng một lần khi có mạng lại
 * (khoá chống ghi trùng `Idempotency-Key`). Chỉ khi máy chủ nhận việc gửi lại (`offlineReplay`).
 */

const REPLAY: Routes = { 'GET /api/driver/capabilities': () => ok({ deliveryProof: true, offlineReplay: true }) }

it('TC-F14-M07 – an unload made offline is queued on the device and sent exactly once when back online', async () => {
  const routes = onTrip({ ...REPLAY, 'POST /api/driver/packages/7001/unload': () => ok({ remainingPackagesCount: 1 }) })
  const device = { online: true, files: memoryFiles() }
  const { driver, calls } = backend(routes, { id: '15' }, device)
  await driver.fetchSupport()
  await driver.fetchMyTrips()
  await driver.fetchTripScreen('41')
  calls.length = 0
  const queue = driver.offline
  if (queue === null) throw new Error('nguồn này không có hàng chờ')

  device.online = false
  await driver.confirmUnload('41', { stop: STOP_KEY, method: 'QR', code: 'lm-qr-7001' })
  const unloadPosts = () => calls.filter((call) => call.method === 'POST' && call.path === '/api/driver/packages/7001/unload')
  expect(unloadPosts()).toHaveLength(0)
  expect(queue.list().map(({ command }) => command.kind)).toEqual(['unload'])
  const [queued] = queue.list()
  expect(stopOf(await driver.fetchTripScreen('41')).items[0]).toMatchObject({ id: '7001', unloaded: true, queued: true })

  device.online = true
  await queue.flush()
  expect(unloadPosts()).toEqual([
    expect.objectContaining({ body: { method: 'QR' }, query: { driverId: '15' }, headers: expect.objectContaining({ 'Idempotency-Key': queued?.id }) }),
  ])
  expect(queue.list()).toEqual([])

  // Lần gửi sau không gửi lại việc đã nhận
  await queue.flush()
  expect(unloadPosts()).toHaveLength(1)
})
