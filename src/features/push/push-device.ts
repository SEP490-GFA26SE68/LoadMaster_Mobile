import Constants from 'expo-constants'
import { Platform } from 'react-native'

import { hasNativeModule } from '@/lib/native-module'

/*
 * Phần thông báo của máy, qua `expo-notifications`. Gói chỉ được tải khi bản cài có module native (bản dev client cũ thì không có) và app có
 * mã dự án EAS — thiếu một trong hai là không lấy được token, tính năng ẩn.
 */

type Notifications = typeof import('expo-notifications')
type Tap = NonNullable<ReturnType<Notifications['getLastNotificationResponse']>>

/** Kênh Android mà máy chủ gửi vào (`channelId`). */
const CHANNEL = 'default'

export type PushToken = { readonly token: string } | { readonly error: 'denied' | 'unavailable' }

export type PushData = Readonly<Record<string, unknown>>

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId
}

export function pushSupported(): boolean {
  return Platform.OS !== 'web' && projectId() !== undefined && hasNativeModule('ExpoPushTokenManager')
}

function notifications(): Notifications | null {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- chỉ tải khi bản cài có module native
  return pushSupported() ? (require('expo-notifications') as Notifications) : null
}

/** App đang mở cũng hiện thông báo như khi ở nền. Gọi một lần lúc app tải. */
export function showPushInForeground(): void {
  notifications()?.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  })
}

/** Token của máy; `ask` là được hỏi quyền (người dùng vừa bật ở Cài đặt). */
export async function devicePushToken(channelName: string, ask: boolean): Promise<PushToken> {
  const push = notifications()
  if (push === null) return { error: 'unavailable' }
  try {
    // Android 13 chỉ hỏi quyền khi app đã có kênh thông báo
    if (Platform.OS === 'android') await push.setNotificationChannelAsync(CHANNEL, { name: channelName, importance: push.AndroidImportance.HIGH })
    const held = await push.getPermissionsAsync()
    const { granted } = held.granted || !ask ? held : await push.requestPermissionsAsync()
    if (!granted) return { error: 'denied' }
    return { token: (await push.getExpoPushTokenAsync({ projectId: projectId() })).data }
  } catch {
    return { error: 'unavailable' }
  }
}

/** Máy thôi nhận mọi thông báo đẩy của app, không cần máy chủ. */
export async function forgetDevicePush(): Promise<void> {
  await notifications()
    ?.unregisterForNotificationsAsync()
    .catch(() => undefined)
}

/** Nghe người dùng bấm thông báo, kể cả lần bấm đã mở app. Mỗi lần bấm báo đúng một lần; trả hàm thôi nghe. */
export function listenForPushTaps(listener: (data: PushData) => void): () => void {
  const push = notifications()
  if (push === null) return () => undefined
  const seen = new Set<string>()
  function take({ notification: { request } }: Tap) {
    if (seen.has(request.identifier)) return
    seen.add(request.identifier)
    push?.clearLastNotificationResponse()
    listener(request.content.data ?? {})
  }
  const subscription = push.addNotificationResponseReceivedListener(take)
  const launch = push.getLastNotificationResponse()
  if (launch !== null) take(launch)
  return () => subscription.remove()
}
