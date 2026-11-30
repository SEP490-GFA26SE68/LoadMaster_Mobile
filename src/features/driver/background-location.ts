import * as Location from 'expo-location'
import { PermissionsAndroid, Platform } from 'react-native'

import { hasNativeModule } from '@/lib/native-module'
import { palette } from '@/theme/tokens'

/** Tên việc nền của GPS tài xế: máy nhớ lượt theo dõi theo tên này qua cả lần đóng app. */
export const DRIVER_GPS_TASK = 'loadmaster-driver-gps'

/** Nhịp máy giao điểm khi app ở nền — bằng nhịp gửi lên máy chủ, để máy không phải dậy thừa. */
const BACKGROUND_INTERVAL_MS = 30_000

/** Android 13 trở lên mới hỏi quyền hiện thông báo. */
const ANDROID_NOTIFICATION_PERMISSION = 33

/** Nhận một điểm máy giao. Trả hứa thì việc nền chờ xong (gửi xong lên máy chủ) rồi mới cho máy ngủ lại. */
export type LocationReceiver = (location: Location.LocationObject) => void | Promise<void>

/** Chữ của thông báo thường trực trên Android khi đang theo dõi nền. */
export type BackgroundNotice = { readonly title: string; readonly body: string }

type TaskManagerApi = {
  defineTask: (name: string, executor: (body: { data: { locations?: Location.LocationObject[] } | undefined; error: unknown }) => Promise<void>) => void
}

const receivers = new Set<LocationReceiver>()
let notice: BackgroundNotice = { title: '', body: '' }
let running = false
let askedNotification = false
let queue: Promise<unknown> = Promise.resolve()

/** Việc nền khai lúc tải module (`_layout` của app nhập file này). Bản cài thiếu `expo-task-manager` thì chỉ gửi vị trí khi mở app. */
const available = defineDriverTask()

function defineDriverTask(): boolean {
  if (!hasNativeModule('ExpoTaskManager')) return false
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- chỉ khi bản cài có module native
    const manager = require('expo-task-manager') as TaskManagerApi
    manager.defineTask(DRIVER_GPS_TASK, handleTask)
    return true
  } catch {
    return false
  }
}

async function handleTask({ data, error }: { data: { locations?: Location.LocationObject[] } | undefined; error: unknown }): Promise<void> {
  // Lượt của lần mở app trước: không phiên nào nhận nên thôi theo dõi
  if (receivers.size === 0) return inOrder(stopUpdates)
  const latest = data?.locations?.at(-1)
  if (error || latest === undefined) return
  await Promise.all([...receivers].map((receiver) => receiver(latest)))
}

/** Bật, tắt theo dõi nền đi lần lượt: tắt ngay sau khi bật thì lượt tắt chờ máy mở xong rồi mới chạy. */
function inOrder<T>(step: () => Promise<T>): Promise<T> {
  const next = queue.then(step)
  queue = next.catch(() => undefined)
  return next
}

async function stopUpdates(): Promise<void> {
  running = false
  try {
    if (await Location.hasStartedLocationUpdatesAsync(DRIVER_GPS_TASK)) await Location.stopLocationUpdatesAsync(DRIVER_GPS_TASK)
  } catch {
    // Máy không còn lượt nào mang tên này
  }
}

/** Thông báo thường trực cần quyền từ Android 13; hỏi một lần mỗi lần mở app. Từ chối thì vẫn theo dõi, chỉ không thấy thông báo. */
async function askNotificationPermission(): Promise<void> {
  if (askedNotification || Platform.OS !== 'android' || Number(Platform.Version) < ANDROID_NOTIFICATION_PERMISSION) return
  askedNotification = true
  try {
    await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS')
  } catch {
    // Không hỏi được thì theo dõi như khi bị từ chối
  }
}

async function reconcile(): Promise<boolean> {
  if (receivers.size === 0) {
    if (running) await stopUpdates()
    return false
  }
  if (running) return true
  await askNotificationPermission()
  if (receivers.size === 0) return false
  try {
    await Location.startLocationUpdatesAsync(DRIVER_GPS_TASK, {
      accuracy: Location.Accuracy.High,
      timeInterval: BACKGROUND_INTERVAL_MS,
      distanceInterval: 0,
      activityType: Location.ActivityType.AutomotiveNavigation,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: notice.title,
        notificationBody: notice.body,
        notificationColor: palette.cyan[700],
        killServiceOnDestroy: true,
      },
    })
    running = true
  } catch {
    running = false
  }
  return running
}

/**
 * Theo dõi vị trí cả khi khoá màn hình hay chuyển ứng dụng: Android chạy dịch vụ tiền cảnh có thông báo thường trực, iOS hiện dấu vị trí.
 * Không xin quyền vị trí "luôn luôn" — chỉ quyền khi dùng app, và lượt theo dõi bắt đầu lúc app đang mở; đóng hẳn app là dừng. Trả `false`
 * khi máy không theo dõi nền được (bản cài cũ, hệ điều hành từ chối): nơi gọi vẫn gửi vị trí khi mở app.
 */
export async function startBackgroundLocation(receiver: LocationReceiver, text: BackgroundNotice): Promise<boolean> {
  if (!available) return false
  receivers.add(receiver)
  notice = text
  return inOrder(reconcile)
}

/** Thôi nhận điểm; hết người nhận thì máy thôi theo dõi (chờ xong mới trả). */
export async function stopBackgroundLocation(receiver: LocationReceiver): Promise<void> {
  if (!receivers.delete(receiver)) return
  await inOrder(reconcile)
}

/** Lúc mở app: lượt theo dõi còn lại từ lần mở trước (app bị hệ thống đóng giữa chừng) thì dừng. */
export async function stopStaleBackgroundLocation(): Promise<void> {
  if (!available) return
  await inOrder(async () => {
    if (receivers.size === 0) await stopUpdates()
  })
}
