import { focusManager, type QueryClient } from '@tanstack/react-query'
import * as Location from 'expo-location'

import { isTransientError } from '@/data/http'

import { startBackgroundLocation, stopBackgroundLocation, type BackgroundNotice } from './background-location'
import { postLocation, setDriverGps } from './driver-api'
import type { LocationRequest } from './driver-model'
import { locationInput } from './location-input'
import { driverKeys } from './useDriverQueries'

/** Nhịp gửi vị trí của điện thoại tài xế: 30 giây, bằng nhịp ghi vị trí của kho (như web). */
const GPS_SEND_INTERVAL_MS = 30_000

/** App ở nền: máy giao điểm khoảng 30 giây một lần, có khi sớm vài giây — sớm hơn mức này mới là thừa. */
const BACKGROUND_SEND_GAP_MS = 25_000

/** Nhịp đọc GPS trên máy cho camera bám xe — gửi lên máy chủ vẫn 30 giây. */
const GPS_WATCH_INTERVAL_MS = 1_000

/** Android: thêm điểm khi xe đi được khoảng này, dù chưa hết nhịp thời gian. */
const GPS_WATCH_DISTANCE_M = 5

/** Gửi lỗi vì mạng hay máy chủ tạm thời: thử lại sau 30, 60 rồi tối đa 120 giây, vẫn giữ GPS bật. */
export const GPS_RETRY_MAX_MS = 120_000

/** Lỗi đi qua được khi thử lại: mất mạng, hết giờ, máy chủ lỗi hoặc quá tải. Lỗi khác (chuyến không còn chạy, nguồn từ chối) tắt GPS. */
export const isTransientGpsError: (error: unknown) => boolean = isTransientError

/** Lần thử lại thứ `failures` cách lần lỗi bao lâu. */
export const gpsRetryDelayMs = (failures: number) => Math.min(GPS_SEND_INTERVAL_MS * 2 ** Math.max(0, failures - 1), GPS_RETRY_MAX_MS)

/** Vì sao GPS thật đang tắt: tài xế tắt, chưa được cấp quyền, định vị của máy tắt, mất tín hiệu, hoặc nguồn dữ liệu từ chối điểm vị trí. */
export type GpsStopReason = 'user' | 'denied' | 'servicesOff' | 'lost' | 'error'

export type DeviceLocationState =
  | { readonly status: 'off'; readonly reason?: GpsStopReason; readonly error?: unknown }
  /** Đã bật, đang chờ quyền vị trí và điểm GPS đầu tiên. */
  | { readonly status: 'requesting' }
  /** Đang gửi; `sentAt` là giờ nguồn ghi điểm vị trí gần nhất. */
  | { readonly status: 'active'; readonly sentAt: string }
  /** Vẫn bật nhưng lần gửi gần nhất lỗi tạm thời; `sentAt` là lần gửi được gần nhất (nếu có). */
  | { readonly status: 'retrying'; readonly sentAt?: string; readonly error: unknown }

/** Điểm GPS mới nhất trên máy — bản đồ và chỉ đường dùng chung, không gọi hook lần hai. */
export type DeviceGpsPoint = { readonly lat: number; readonly lng: number; readonly heading: number; readonly speedKmh?: number }

/** Phiên GPS của một chuyến: mọi màn của chuyến nghe chung một phiên. */
export type GpsSession = {
  readonly tripId: string
  enabled: boolean
  state: DeviceLocationState
  latest: DeviceGpsPoint | null
  /** Máy có theo dõi cả khi app ở nền không. */
  background: boolean
  client: QueryClient | null
  /** Chữ của thông báo thường trực, theo ngôn ngữ của app (màn đặt). */
  notice: BackgroundNotice
  readonly listeners: Set<() => void>
  stopWatch: (() => void) | null
}

const sessions = new Map<string, GpsSession>()

export function gpsSession(tripId: string): GpsSession {
  const existing = sessions.get(tripId)
  if (existing) return existing
  const created: GpsSession = {
    tripId,
    enabled: false,
    state: { status: 'off' },
    latest: null,
    background: false,
    client: null,
    notice: { title: '', body: '' },
    listeners: new Set(),
    stopWatch: null,
  }
  sessions.set(tripId, created)
  return created
}

function notify(session: GpsSession) {
  for (const listener of session.listeners) listener()
}

function beginWatch(session: GpsSession) {
  session.stopWatch?.()
  let pending: LocationRequest | null = null
  let pointAt = 0
  let stopped = false
  let announced = false
  let subscription: Location.LocationSubscription | null = null
  let timer: ReturnType<typeof setInterval> | null = null
  let failures = 0
  let retryAt = 0
  let attemptedAt = 0
  let lastSentAt: string | undefined

  const stop = (reason: GpsStopReason, error?: unknown) => {
    if (stopped) return
    stopped = true
    session.enabled = false
    session.latest = null
    session.background = false
    session.state = { status: 'off', reason, error }
    session.stopWatch = null
    subscription?.remove()
    subscription = null
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
    void stopBackgroundLocation(ingest)
    if (announced) setDriverGps(session.tripId, false).catch(() => undefined)
    notify(session)
  }

  const dueInBackground = () => Date.now() - attemptedAt >= BACKGROUND_SEND_GAP_MS

  async function send(): Promise<void> {
    if (pending === null || stopped || Date.now() < retryAt) return
    attemptedAt = Date.now()
    try {
      const { recordedAt } = await postLocation(session.tripId, pending)
      if (stopped) return
      failures = 0
      retryAt = 0
      lastSentAt = recordedAt
      session.state = { status: 'active', sentAt: recordedAt }
      notify(session)
      // App ở nền: chỉ đánh dấu dữ liệu cũ, mở app lại mới đọc — không tải cả màn mỗi 30 giây khi không ai xem
      void session.client?.invalidateQueries({ queryKey: driverKeys.all, refetchType: focusManager.isFocused() ? 'active' : 'none' })
    } catch (error) {
      if (stopped) return
      if (!isTransientGpsError(error)) return stop('error', error)
      failures += 1
      retryAt = Date.now() + gpsRetryDelayMs(failures)
      session.state = { status: 'retrying', sentAt: lastSentAt, error }
      notify(session)
    }
  }

  /**
   * Điểm mới từ lượt theo dõi khi mở app, hoặc từ việc nền. Ở nền hẹn giờ 30 giây không chắc chạy, nên chính điểm máy giao làm nhịp gửi;
   * việc nền chờ hứa trả về rồi mới cho máy ngủ.
   */
  async function ingest({ coords, timestamp }: Location.LocationObject): Promise<void> {
    if (stopped || timestamp < pointAt) return
    pointAt = timestamp
    const first = pending === null
    pending = locationInput(coords)
    session.latest = { lat: pending.lat, lng: pending.lng, heading: pending.heading ?? 0, speedKmh: pending.speedKmh }
    notify(session)
    if (first || (!focusManager.isFocused() && dueInBackground())) await send()
  }

  async function start() {
    if (!(await Location.hasServicesEnabledAsync())) return stop('servicesOff')
    const permission = await Location.requestForegroundPermissionsAsync()
    if (stopped) return
    if (!permission.granted) return stop('denied')
    announced = true
    await setDriverGps(session.tripId, true)
    if (stopped) return
    const watch = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: GPS_WATCH_INTERVAL_MS, distanceInterval: GPS_WATCH_DISTANCE_M },
      (location) => void ingest(location),
      // Máy có thể ngắt lượt theo dõi này khi app xuống nền: việc nền còn chạy thì chưa phải mất tín hiệu
      () => {
        if (!session.background || focusManager.isFocused()) stop('lost')
      },
    )
    if (stopped) {
      watch.remove()
      return
    }
    subscription = watch
    timer = setInterval(() => {
      if (focusManager.isFocused() || dueInBackground()) void send()
    }, GPS_SEND_INTERVAL_MS)
    if (typeof timer === 'object' && timer !== null && 'unref' in timer) (timer as { unref: () => void }).unref()
    const background = await startBackgroundLocation(ingest, session.notice)
    if (stopped || !background) return
    session.background = true
    notify(session)
  }

  session.stopWatch = () => stop('user')
  start().catch((error: unknown) => stop('error', error))
}

export function setGpsEnabled(session: GpsSession, next: boolean) {
  if (next) {
    session.enabled = true
    session.state = { status: 'requesting' }
    notify(session)
    beginWatch(session)
    return
  }
  session.stopWatch?.()
  session.stopWatch = null
  session.enabled = false
  session.latest = null
  session.state = { status: 'off', reason: 'user' }
  notify(session)
}

/** Một màn của chuyến nghe phiên; hết màn nào nghe thì phiên dừng và mất. */
export function listenGpsSession(session: GpsSession, onChange: () => void): () => void {
  session.listeners.add(onChange)
  return () => {
    session.listeners.delete(onChange)
    if (session.listeners.size > 0) return
    session.stopWatch?.()
    sessions.delete(session.tripId)
  }
}

/** Test: mỗi file đưa phiên GPS về trống, cùng lúc với `resetNativeMocks`. */
function resetGpsSessions() {
  for (const session of [...sessions.values()]) {
    session.stopWatch?.()
    session.listeners.clear()
  }
  sessions.clear()
}

;(globalThis as { resetGpsForTest?: () => void }).resetGpsForTest = resetGpsSessions
