import { focusManager } from '@tanstack/react-query'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import {
  backgroundUpdates,
  emitBackgroundPosition,
  emitPosition,
  failPosition,
  locationWatchers,
  refuseBackgroundUpdates,
  resetNativeMocks,
} from '@/test/native-mocks'
import { renderApp } from '@/test/render'

import { postLocation } from './driver-api'
import { GpsToggle } from './GpsToggle'
import { useDeviceLocation } from './useDeviceLocation'

jest.mock('./driver-api', () => ({
  ...jest.requireActual<typeof import('./driver-api')>('./driver-api'),
  postLocation: jest.fn(),
  setDriverGps: jest.fn(async () => undefined),
}))

const post = jest.mocked(postLocation)
const START = new Date('2026-11-30T08:00:00Z').getTime()
const BACKGROUND_HINT = 'Vẫn gửi khi khoá màn hình hoặc chuyển ứng dụng. Đóng hẳn ứng dụng là dừng.'
const FOREGROUND_HINT = 'Chỉ gửi khi đang mở ứng dụng.'

let now = START

function Trip() {
  const gps = useDeviceLocation('TRIP-010')
  return <GpsToggle localOnly={false} enabled={gps.enabled} state={gps.state} background={gps.background} toggle={gps.toggle} />
}

const at = (latitude: number) => ({ latitude, longitude: 106.77, speed: 10, heading: 90 })
const pass = (seconds: number) => {
  now += seconds * 1000
}
const gpsSwitch = () => screen.getByRole('switch', { name: 'Dùng GPS thật' })

/** Bật GPS và gửi điểm đầu khi app ở tiền cảnh. */
async function driving() {
  const view = await renderApp(<Trip />)
  await fireEvent.press(await screen.findByRole('switch', { name: 'Dùng GPS thật' }))
  await waitFor(() => expect(locationWatchers()).toBe(1))
  await act(async () => emitPosition(at(10.85)))
  expect(post).toHaveBeenCalledTimes(1)
  return view
}

/** Như `driving`, rồi app xuống nền khi máy đã theo dõi nền. */
async function drivingInBackground() {
  const view = await driving()
  await waitFor(() => expect(backgroundUpdates()).not.toBeNull())
  focusManager.setFocused(false)
  return view
}

beforeEach(() => {
  now = START
  jest.spyOn(Date, 'now').mockImplementation(() => now)
  post.mockReset()
  post.mockImplementation(async () => ({ recordedAt: new Date(now).toISOString() }) as never)
})

afterEach(() => {
  focusManager.setFocused(undefined)
  resetNativeMocks()
  jest.restoreAllMocks()
})

test('bật GPS: máy theo dõi cả khi app ở nền, màn nói vẫn gửi khi khoá màn hình', async () => {
  await driving()
  await waitFor(() =>
    expect(backgroundUpdates()).toMatchObject({
      options: { foregroundService: { notificationTitle: 'Đang gửi vị trí xe', notificationBody: 'Mở LoadMaster để xem chuyến hoặc tắt GPS.' } },
    }),
  )
  expect(await screen.findByText(BACKGROUND_HINT)).toBeOnTheScreen()
})

test('app ở nền: gửi điểm máy giao mỗi 30 giây, điểm tới sớm hơn chỉ giữ lại', async () => {
  await drivingInBackground()

  pass(10)
  await act(() => emitBackgroundPosition(at(10.86)))
  expect(post).toHaveBeenCalledTimes(1)

  pass(20)
  await act(() => emitBackgroundPosition(at(10.87)))
  expect(post).toHaveBeenCalledTimes(2)
  expect(post.mock.calls[1]?.[1]).toMatchObject({ lat: 10.87, lng: 106.77 })

  // Máy giao điểm sớm hơn nhịp vài giây vẫn gửi, không dồn thành 60 giây
  pass(27)
  await act(() => emitBackgroundPosition(at(10.88)))
  expect(post).toHaveBeenCalledTimes(3)
})

test('chưa có điểm nào mà app đã xuống nền: điểm đầu gửi ngay', async () => {
  await renderApp(<Trip />)
  await fireEvent.press(await screen.findByRole('switch', { name: 'Dùng GPS thật' }))
  await waitFor(() => expect(backgroundUpdates()).not.toBeNull())
  focusManager.setFocused(false)
  await act(() => emitBackgroundPosition(at(10.86)))
  expect(post).toHaveBeenCalledTimes(1)
})

test('app ở tiền cảnh: điểm của việc nền không gửi thêm ngoài nhịp 30 giây', async () => {
  await driving()
  await waitFor(() => expect(backgroundUpdates()).not.toBeNull())
  pass(40)
  await act(() => emitBackgroundPosition(at(10.86)))
  expect(post).toHaveBeenCalledTimes(1)
})

test('điểm cũ hơn điểm đang giữ bị bỏ', async () => {
  await drivingInBackground()
  pass(60)
  await act(() => emitBackgroundPosition(at(9.99), START - 5_000))
  expect(post).toHaveBeenCalledTimes(1)
})

test('mất mạng khi app ở nền: giữ GPS bật, chỉ gửi lại khi tới lần thử', async () => {
  await drivingInBackground()
  post.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'))
  pass(30)
  await act(() => emitBackgroundPosition(at(10.86)))
  expect(post).toHaveBeenCalledTimes(2)
  expect(gpsSwitch()).toBeChecked()

  // Lần thử đầu hẹn sau 30 giây: điểm tới sớm hơn không gửi
  pass(26)
  await act(() => emitBackgroundPosition(at(10.87)))
  expect(post).toHaveBeenCalledTimes(2)
  pass(10)
  await act(() => emitBackgroundPosition(at(10.88)))
  expect(post).toHaveBeenCalledTimes(3)
  expect(gpsSwitch()).toBeChecked()
})

test('lượt theo dõi tiền cảnh báo mất tín hiệu lúc app ở nền: việc nền vẫn chạy nên không tắt', async () => {
  await drivingInBackground()
  await act(async () => failPosition())
  expect(gpsSwitch()).toBeChecked()

  focusManager.setFocused(true)
  await act(async () => failPosition())
  await waitFor(() => expect(gpsSwitch()).not.toBeChecked())
  await waitFor(() => expect(backgroundUpdates()).toBeNull())
})

test('tắt GPS, hoặc rời màn chuyến: thôi theo dõi nền', async () => {
  const view = await driving()
  await waitFor(() => expect(backgroundUpdates()).not.toBeNull())
  await fireEvent.press(gpsSwitch())
  await waitFor(() => expect(backgroundUpdates()).toBeNull())
  expect(screen.queryByText(BACKGROUND_HINT)).toBeNull()

  await fireEvent.press(gpsSwitch())
  await waitFor(() => expect(backgroundUpdates()).not.toBeNull())
  await view.unmount()
  await waitFor(() => expect(backgroundUpdates()).toBeNull())
})

test('máy không cho theo dõi nền: vẫn gửi khi mở app, màn nói rõ', async () => {
  refuseBackgroundUpdates()
  await driving()
  expect(await screen.findByText(FOREGROUND_HINT)).toBeOnTheScreen()
  expect(gpsSwitch()).toBeChecked()
})
