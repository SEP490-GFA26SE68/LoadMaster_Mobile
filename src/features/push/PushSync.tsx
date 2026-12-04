import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useEffect } from 'react'

import { useOnline } from '@/data/network'
import { useLocale } from '@/lib/i18n'

import { listenForPushTaps } from './push-device'
import { syncPush, usePushPreference } from './push-session'
import { usePushEnabledQuery } from './usePush'

/** Chuông của từng vai trò: đọc lại khi một thông báo đẩy được bấm. */
const BELL_KEYS = [
  ['driver', 'notifications'],
  ['monitoring', 'notifications'],
  ['warehouse', 'notifications'],
]

/**
 * Nửa "đang đăng nhập" của thông báo đẩy, không vẽ gì: máy đã bật thì đăng ký lại cho người đang dùng (mở app, đổi ngôn ngữ, có mạng
 * lại), và bấm một thông báo thì mở màn Thông báo ở đúng thông báo đó — kể cả cú bấm đã mở app.
 */
export function PushSync() {
  const { locale } = useLocale()
  const online = useOnline()
  const on = usePushPreference() === 'on'
  const enabled = usePushEnabledQuery().data === true
  const client = useQueryClient()
  const router = useRouter()

  useEffect(() => {
    if (on && enabled && online) void syncPush(locale)
  }, [on, enabled, online, locale])

  useEffect(() => {
    return listenForPushTaps(({ notificationId }) => {
      for (const queryKey of BELL_KEYS) void client.invalidateQueries({ queryKey })
      const params = typeof notificationId === 'string' ? { open: notificationId } : {}
      // Cú bấm mở app tới trước khi trình điều hướng dựng xong
      setTimeout(() => router.push({ pathname: '/notifications', params }), 0)
    })
  }, [client, router])

  return null
}
