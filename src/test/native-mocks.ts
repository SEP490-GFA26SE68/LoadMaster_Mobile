import { createElement, useSyncExternalStore } from 'react'
import { View, type ViewProps } from 'react-native'

/**
 * Bản chạy trong Node của các module native mà màn tài xế dùng — `src/test/setup.ts` nối chúng vào `jest.mock`, test điều khiển chúng qua
 * các hàm dưới đây. Mỗi file test có một bản riêng; `resetNativeMocks()` đưa về mặc định (camera và vị trí đã được cấp quyền).
 */

type Permission = { readonly granted: boolean; readonly canAskAgain: boolean; readonly status: 'granted' | 'denied'; readonly expires: 'never' }
type Coords = { readonly latitude: number; readonly longitude: number; readonly speed: number | null; readonly heading: number | null }
type Watcher = { readonly callback: (location: { coords: Coords; timestamp: number }) => void; readonly onError: ((reason: string) => void) | undefined }
type AuthResult = { readonly success: true } | { readonly success: false; readonly error: string }
type TaskExecutor = (body: { readonly data: unknown; readonly error: { readonly message: string } | null }) => Promise<unknown>

const permission = (granted: boolean, canAskAgain = true): Permission => ({ granted, canAskAgain, status: granted ? 'granted' : 'denied', expires: 'never' })

const state = {
  camera: permission(true) as Permission | null,
  locationServices: true,
  locationGranted: true,
  watchers: new Set<Watcher>(),
  background: null as { readonly task: string; readonly options: object } | null,
  backgroundAllowed: true,
  deviceLock: 3,
  authResult: { success: true } as AuthResult,
  files: new Map<string, readonly number[]>(),
  saveFails: false,
  sharing: true,
  focused: true,
  focusListeners: new Set<() => void>(),
  params: {} as Record<string, string>,
  push: pushDevice(),
}

export function resetNativeMocks(): void {
  state.camera = permission(true)
  state.locationServices = true
  state.locationGranted = true
  state.watchers.clear()
  state.background = null
  state.backgroundAllowed = true
  state.deviceLock = 3
  state.authResult = { success: true }
  state.files.clear()
  state.saveFails = false
  state.sharing = true
  state.focused = true
  state.params = {}
  state.push = pushDevice()
  expoNotifications.requestPermissionsAsync.mockClear()
  expoNotifications.setNotificationChannelAsync.mockClear()
  expoNotifications.unregisterForNotificationsAsync.mockClear()
  expoPrint.printAsync.mockReset()
  expoPrint.printToFileAsync.mockClear()
  expoSharing.shareAsync.mockReset()
  expoSpeech.speak.mockReset()
  expoSpeech.stop.mockReset()
  expoLocalAuthentication.authenticateAsync.mockClear()
  const reset = globalThis as Partial<Record<'resetGpsForTest' | 'resetAppLockForTest' | 'resetPreferencesForTest' | 'resetPushForTest', () => void>>
  reset.resetGpsForTest?.()
  reset.resetAppLockForTest?.()
  reset.resetPreferencesForTest?.()
  reset.resetPushForTest?.()
}

/** Quyền camera lúc màn mở; `null` là máy chưa trả lời. */
export function setCameraPermission(granted: boolean | null, canAskAgain = true): void {
  state.camera = granted === null ? null : permission(granted, canAskAgain)
}

/** Định vị của máy có bật không, và người dùng có cấp quyền vị trí khi được hỏi không. */
export function setLocation({ services = true, granted = true }: { services?: boolean; granted?: boolean }): void {
  state.locationServices = services
  state.locationGranted = granted
}

/** Số lượt theo dõi vị trí đang mở: màn dừng GPS thì về 0. */
export function locationWatchers(): number {
  return state.watchers.size
}

/** Máy báo một vị trí mới cho mọi lượt theo dõi đang mở. */
export function emitPosition(coords: Coords): void {
  for (const watcher of state.watchers) watcher.callback({ coords, timestamp: Date.now() })
}

/** Máy mất tín hiệu vị trí. */
export function failPosition(reason = 'lost'): void {
  for (const watcher of state.watchers) watcher.onError?.(reason)
}

/** Việc nền đã khai (`defineTask`): khai một lần khi tải module nên `resetNativeMocks` không xoá. */
const tasks = new Map<string, TaskExecutor>()

/** Lượt theo dõi vị trí nền đang chạy (tên việc và tuỳ chọn đã đưa cho máy); không có thì `null`. */
export function backgroundUpdates(): { readonly task: string; readonly options: object } | null {
  return state.background
}

/** Máy từ chối theo dõi vị trí nền (bản cài cũ, app không ở tiền cảnh…). */
export function refuseBackgroundUpdates(): void {
  state.backgroundAllowed = false
}

/** Lượt theo dõi nền còn lại từ lần mở app trước. */
export function leaveBackgroundUpdates(task: string): void {
  state.background = { task, options: {} }
}

/** Máy giao một vị trí cho việc nền đang chạy, kể cả khi app đang ở nền. */
export async function emitBackgroundPosition(coords: Coords, timestamp = Date.now()): Promise<void> {
  if (state.background === null) return
  await tasks.get(state.background.task)?.({ data: { locations: [{ coords, timestamp }] }, error: null })
}

/** Máy báo lỗi cho việc nền đang chạy. */
export async function failBackgroundPosition(message = 'lost'): Promise<void> {
  if (state.background === null) return
  await tasks.get(state.background.task)?.({ data: undefined, error: { message } })
}

export const expoTaskManager = {
  defineTask: (name: string, executor: TaskExecutor) => void tasks.set(name, executor),
}

/** Khoá màn hình của máy: 0 chưa đặt, 1 mã PIN, 3 vân tay hay khuôn mặt. */
export function setDeviceLock(level: 0 | 1 | 3): void {
  state.deviceLock = level
}

/** Máy trả lời thế nào khi app hỏi vân tay, khuôn mặt hoặc mã PIN: xác nhận được, hay lỗi (`user_cancel`, `lockout`, `not_enrolled`…). */
export function setDeviceAuth(result: 'ok' | string): void {
  state.authResult = result === 'ok' ? { success: true } : { success: false, error: result }
}

/** App đã hỏi máy xác nhận bao nhiêu lần. */
export function deviceAuthPrompts(): number {
  return expoLocalAuthentication.authenticateAsync.mock.calls.length
}

export const expoLocalAuthentication = {
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: async () => state.deviceLock,
  authenticateAsync: jest.fn(async (_options?: object) => state.authResult),
}

type PushTap = { notification: { request: { identifier: string; content: { data: Record<string, unknown> } } }; actionIdentifier: string }

function pushDevice() {
  return {
    granted: false,
    allows: true,
    canAskAgain: true,
    token: 'ExponentPushToken[abcdefghij0123456789]' as string | null,
    last: null as PushTap | null,
    listeners: new Set<(tap: PushTap) => void>(),
  }
}

/** Máy với thông báo đẩy: đã cấp quyền chưa, hỏi thì có cấp không, và token máy nhận được (`null` là không lấy được). */
export function setPushDevice(device: Partial<Pick<ReturnType<typeof pushDevice>, 'granted' | 'allows' | 'canAskAgain' | 'token'>>): void {
  Object.assign(state.push, device)
}

let taps = 0
const tapOf = (data: Record<string, unknown>): PushTap => ({
  notification: { request: { identifier: `tap-${(taps += 1)}`, content: { data } } },
  actionIdentifier: 'default',
})

/** Người dùng bấm một thông báo đẩy khi app đang chạy; `launch` là bấm lúc app còn tắt, trước khi app mở. */
export function tapPush(data: Record<string, unknown>, launch = false): void {
  if (launch) state.push.last = tapOf(data)
  else for (const listener of [...state.push.listeners]) listener(tapOf(data))
}

const pushPermission = () => ({ granted: state.push.granted, canAskAgain: state.push.canAskAgain })

export const expoNotifications = {
  DEFAULT_ACTION_IDENTIFIER: 'default',
  AndroidImportance: { HIGH: 6 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async (_id: string, _channel: object) => null),
  getPermissionsAsync: async () => pushPermission(),
  requestPermissionsAsync: jest.fn(async () => {
    state.push.granted = state.push.allows
    return pushPermission()
  }),
  getExpoPushTokenAsync: async (_options: object) => {
    if (state.push.token === null) throw new Error('FIS_AUTH_ERROR')
    return { data: state.push.token, type: 'expo' }
  },
  unregisterForNotificationsAsync: jest.fn(async () => undefined),
  getLastNotificationResponse: () => state.push.last,
  clearLastNotificationResponse: () => {
    state.push.last = null
  },
  addNotificationResponseReceivedListener: (listener: (tap: PushTap) => void) => {
    state.push.listeners.add(listener)
    return { remove: () => state.push.listeners.delete(listener) }
  },
}

/** Tham số của route đang mở (`useLocalSearchParams`). */
export function setRouteParams(params: Record<string, string>): void {
  state.params = params
}

export const expoCamera = {
  /** Khung camera là một `View` mang đủ prop: test gửi mã bằng `fireEvent(camera, 'barcodeScanned', { data })`. */
  CameraView: (props: ViewProps) => createElement(View, { ...props, testID: 'qr-camera' }),
  useCameraPermissions: () => [state.camera, async () => state.camera, async () => state.camera] as const,
}

export const expoSpeech = {
  speak: jest.fn(),
  stop: jest.fn(),
}

/** Tệp app đã ghi vào bộ nhớ đệm, theo đường dẫn. */
export function savedFiles(): Readonly<Record<string, readonly number[]>> {
  return Object.fromEntries(state.files)
}

/** Lần ghi tệp kế tiếp hỏng (máy hết chỗ). */
export function failNextSave(): void {
  state.saveFails = true
}

/** Máy có mở được hộp chia sẻ không. */
export function setSharing(available: boolean): void {
  state.sharing = available
}

type PathPart = string | { readonly uri: string }

const uriOf = (parts: readonly PathPart[]) => parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/')

class FakeFile {
  readonly uri: string
  constructor(...parts: readonly PathPart[]) {
    this.uri = uriOf(parts)
  }
  get name(): string {
    return this.uri.slice(this.uri.lastIndexOf('/') + 1)
  }
  get exists(): boolean {
    return state.files.has(this.uri)
  }
  create({ overwrite = false }: { overwrite?: boolean } = {}): void {
    if (!overwrite && state.files.has(this.uri)) throw new Error('tệp đã có')
    state.files.set(this.uri, [])
  }
  write(content: string | Uint8Array): void {
    if (state.saveFails) {
      state.saveFails = false
      throw new Error('hết chỗ')
    }
    state.files.set(this.uri, [...(typeof content === 'string' ? new TextEncoder().encode(content) : content)])
  }
  textSync(): string {
    const bytes = state.files.get(this.uri)
    if (bytes === undefined) throw new Error('không có tệp')
    return new TextDecoder().decode(Uint8Array.from(bytes))
  }
  delete(): void {
    if (!state.files.delete(this.uri)) throw new Error('không có tệp')
  }
}

/** Thư mục giả: có khi còn tệp bên trong. */
class FakeDirectory {
  readonly uri: string
  constructor(...parts: readonly PathPart[]) {
    this.uri = uriOf(parts)
  }
  private paths(): string[] {
    return [...state.files.keys()].filter((path) => path.startsWith(`${this.uri}/`))
  }
  get exists(): boolean {
    return this.paths().length > 0
  }
  create(): void {}
  list(): FakeFile[] {
    return this.paths()
      .filter((path) => !path.slice(this.uri.length + 1).includes('/'))
      .map((path) => new FakeFile(path))
  }
  delete(): void {
    for (const path of this.paths()) state.files.delete(path)
  }
}

export const expoFileSystem = { File: FakeFile, Directory: FakeDirectory, Paths: { cache: 'file:///cache', document: 'file:///document' } }

export const expoPrint = {
  printAsync: jest.fn(async (_options: object) => {}),
  /** Máy dựng PDF từ HTML: bốn byte đầu của mọi tệp PDF ("%PDF"). */
  printToFileAsync: jest.fn(async (_options: object): Promise<{ uri: string; numberOfPages: number; base64?: string }> => ({
    uri: 'file:///cache/print.pdf',
    numberOfPages: 1,
    base64: 'JVBERg==',
  })),
}

export const expoSharing = {
  isAvailableAsync: async () => state.sharing,
  shareAsync: jest.fn(async (_uri: string, _options?: object) => {}),
}

export const expoLocation = {
  Accuracy: { Lowest: 1, Low: 2, Balanced: 3, High: 4, Highest: 5, BestForNavigation: 6 },
  hasServicesEnabledAsync: async () => state.locationServices,
  requestForegroundPermissionsAsync: async () => permission(state.locationGranted),
  getForegroundPermissionsAsync: async () => permission(state.locationGranted),
  watchPositionAsync: async (_options: unknown, callback: Watcher['callback'], onError?: (reason: string) => void) => {
    const watcher: Watcher = { callback, onError }
    state.watchers.add(watcher)
    return { remove: () => void state.watchers.delete(watcher) }
  },
  getLastKnownPositionAsync: async () => null,
  ActivityType: { Other: 1, AutomotiveNavigation: 2, Fitness: 3, OtherNavigation: 4, Airborne: 5 },
  startLocationUpdatesAsync: async (task: string, options: object) => {
    if (!state.backgroundAllowed) throw new Error('máy từ chối theo dõi vị trí nền')
    state.background = { task, options }
  },
  stopLocationUpdatesAsync: async () => {
    state.background = null
  },
  hasStartedLocationUpdatesAsync: async () => state.background !== null,
}

/** Đặt màn đang mở có đang hiện hay không (`useIsFocused` của router giả): `false` như khi một màn khác chồng lên trên. */
export function setScreenFocused(focused: boolean): void {
  state.focused = focused
  for (const listener of state.focusListeners) listener()
}

function useIsFocused(): boolean {
  return useSyncExternalStore(
    (listener) => {
      state.focusListeners.add(listener)
      return () => void state.focusListeners.delete(listener)
    },
    () => state.focused,
  )
}

/** Bộ điều hướng giả: test kiểm màn đã đi đâu bằng `expect(router.push).toHaveBeenCalledWith(…)`. */
export const router = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  navigate: jest.fn(),
  dismissTo: jest.fn(),
  dismissAll: jest.fn(),
  canDismiss: jest.fn(() => true),
  canGoBack: jest.fn(() => true),
}

export const expoRouter = {
  router,
  useRouter: () => router,
  useLocalSearchParams: () => state.params,
  useIsFocused,
  Redirect: () => null,
}
