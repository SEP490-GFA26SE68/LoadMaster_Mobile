import Constants from 'expo-constants'

import { ok, type Routes } from './driver-backend'

/* Thông báo đẩy nối máy chủ giả: bản cài có mã dự án EAS, máy chủ nhận đăng ký. */

/** Bản cài của mọi test trong file có mã dự án EAS (token Expo cần nó). */
export function pushProject(): void {
  const config = Constants.expoConfig as { extra?: object }
  beforeAll(() => {
    config.extra = { eas: { projectId: 'project-test' } }
  })
  afterAll(() => {
    delete config.extra
  })
}

export function servePush(extra: Routes = {}): Routes {
  return {
    'GET /api/notifications/push': () => ok({ enabled: true }),
    'POST /api/notifications/push-tokens': () => ok(null),
    'POST /api/notifications/push-tokens/revoke': () => ok(null),
    ...extra,
  }
}
