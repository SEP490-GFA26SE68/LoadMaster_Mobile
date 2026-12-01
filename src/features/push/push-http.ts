import { Platform } from 'react-native'

import { api, isApiError, type ApiClient } from '@/data/http'

import type { PushApi } from './push-api'

/** Đăng xuất không chờ lâu: quá giờ này thì máy tự thôi nhận thông báo (`push-session.ts`). */
const REVOKE_TIMEOUT_MS = 3000

type Deps = { readonly client?: () => ApiClient }

/** Nguồn máy chủ. Máy chủ cũ (404) là chưa gửi được thông báo đẩy. */
export function httpPushApi({ client = api }: Deps = {}): PushApi {
  return {
    async fetchEnabled() {
      try {
        return (await client().get<{ readonly enabled: boolean }>('/api/notifications/push')).enabled
      } catch (error) {
        if (isApiError(error) && error.status === 404) return false
        throw error
      }
    },
    async register(token, locale) {
      await client().post('/api/notifications/push-tokens', { body: { token, platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID', locale } })
    },
    async revoke(token) {
      await client().post('/api/notifications/push-tokens/revoke', { body: { token }, timeoutMs: REVOKE_TIMEOUT_MS })
    },
  }
}
