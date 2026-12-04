import { PermissionsAndroid, Platform } from 'react-native'

import { backgroundUpdates, emitBackgroundPosition, failBackgroundPosition, leaveBackgroundUpdates, refuseBackgroundUpdates, resetNativeMocks } from '@/test/native-mocks'

import { DRIVER_GPS_TASK, startBackgroundLocation, stopBackgroundLocation, stopStaleBackgroundLocation } from './background-location'

const NOTICE = { title: 'Đang gửi vị trí xe', body: 'Mở LoadMaster để tắt.' }
const HERE = { latitude: 10.85, longitude: 106.77, speed: 10, heading: 90 }

afterEach(() => {
  jest.restoreAllMocks()
  resetNativeMocks()
})

test('bắt đầu: máy theo dõi vị trí nền có thông báo thường trực, đóng hẳn app là dừng', async () => {
  const receiver = jest.fn()
  expect(await startBackgroundLocation(receiver, NOTICE)).toBe(true)
  expect(backgroundUpdates()).toMatchObject({
    task: DRIVER_GPS_TASK,
    options: {
      timeInterval: 30_000,
      distanceInterval: 0,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: { notificationTitle: 'Đang gửi vị trí xe', notificationBody: 'Mở LoadMaster để tắt.', killServiceOnDestroy: true },
    },
  })

  await emitBackgroundPosition(HERE, 1_000)
  expect(receiver).toHaveBeenCalledWith({ coords: HERE, timestamp: 1_000 })
  await stopBackgroundLocation(receiver)
})

test('việc nền chờ phiên gửi xong mới kết thúc, để máy không ngủ giữa chừng', async () => {
  let sent = () => {}
  const receiver = jest.fn(() => new Promise<void>((resolve) => (sent = resolve)))
  await startBackgroundLocation(receiver, NOTICE)
  const finished = jest.fn()
  const task = emitBackgroundPosition(HERE).then(finished)
  await Promise.resolve()
  expect(receiver).toHaveBeenCalledTimes(1)
  expect(finished).not.toHaveBeenCalled()
  sent()
  await task
  await stopBackgroundLocation(receiver)
})

test('hai phiên dùng chung một lượt theo dõi: phiên cuối dừng thì máy mới thôi theo dõi', async () => {
  const first = jest.fn()
  const second = jest.fn()
  await startBackgroundLocation(first, NOTICE)
  await startBackgroundLocation(second, NOTICE)

  await stopBackgroundLocation(first)
  await emitBackgroundPosition(HERE)
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledTimes(1)
  expect(backgroundUpdates()).not.toBeNull()

  await stopBackgroundLocation(second)
  expect(backgroundUpdates()).toBeNull()
})

test('dừng ngay trong lúc máy còn đang mở: không để lại lượt theo dõi nào', async () => {
  const receiver = jest.fn()
  const started = startBackgroundLocation(receiver, NOTICE)
  const stopped = stopBackgroundLocation(receiver)
  await Promise.all([started, stopped])
  expect(backgroundUpdates()).toBeNull()
})

test('máy từ chối: trả false, không ném', async () => {
  refuseBackgroundUpdates()
  const receiver = jest.fn()
  expect(await startBackgroundLocation(receiver, NOTICE)).toBe(false)
  await stopBackgroundLocation(receiver)
})

test('máy báo lỗi cho việc nền: phiên không nhận điểm nào', async () => {
  const receiver = jest.fn()
  await startBackgroundLocation(receiver, NOTICE)
  await failBackgroundPosition()
  expect(receiver).not.toHaveBeenCalled()
  await stopBackgroundLocation(receiver)
})

test('lượt còn lại từ lần mở app trước: điểm tới mà không phiên nào nhận thì dừng', async () => {
  leaveBackgroundUpdates(DRIVER_GPS_TASK)
  await emitBackgroundPosition(HERE)
  expect(backgroundUpdates()).toBeNull()
})

test('lúc mở app: dừng lượt còn lại từ lần trước, không đụng lượt của phiên đang chạy', async () => {
  leaveBackgroundUpdates(DRIVER_GPS_TASK)
  await stopStaleBackgroundLocation()
  expect(backgroundUpdates()).toBeNull()

  const receiver = jest.fn()
  await startBackgroundLocation(receiver, NOTICE)
  await stopStaleBackgroundLocation()
  expect(backgroundUpdates()).not.toBeNull()
  await stopBackgroundLocation(receiver)
})

describe('Android 13 trở lên', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android')
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(34)
  })

  test('hỏi quyền hiện thông báo đúng một lần mỗi lần mở app; từ chối vẫn theo dõi', async () => {
    const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('denied')
    const receiver = jest.fn()
    expect(await startBackgroundLocation(receiver, NOTICE)).toBe(true)
    await stopBackgroundLocation(receiver)
    expect(await startBackgroundLocation(receiver, NOTICE)).toBe(true)
    await stopBackgroundLocation(receiver)
    expect(request).toHaveBeenCalledTimes(1)
    expect(request).toHaveBeenCalledWith('android.permission.POST_NOTIFICATIONS')
  })
})
