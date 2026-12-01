/**
 * Hàm → endpoint backend; mỗi nguồn là một adapter (`push-mock.ts` kho mẫu, `push-http.ts` backend).
 *   fetchPushEnabled     GET  /api/notifications/push
 *   registerPushToken    POST /api/notifications/push-tokens
 *   revokePushToken      POST /api/notifications/push-tokens/revoke
 */
import { createAdapter } from '@/data/adapter'
import type { Locale } from '@/lib/i18n'

import { httpPushApi } from './push-http'
import { mockPushApi } from './push-mock'

/** Hợp đồng đăng ký thông báo đẩy: máy chủ gửi qua Expo tới token của máy, theo người đã đăng ký máy đó. */
export type PushApi = {
  /** Nguồn này có gửi thông báo đẩy không. */
  fetchEnabled(): Promise<boolean>
  register(token: string, locale: Locale): Promise<void>
  revoke(token: string): Promise<void>
}

const adapter = createAdapter<PushApi>('push', { mock: mockPushApi, http: () => httpPushApi() })

export const fetchPushEnabled = () => adapter().fetchEnabled()
export const registerPushToken = (token: string, locale: Locale) => adapter().register(token, locale)
export const revokePushToken = (token: string) => adapter().revoke(token)
