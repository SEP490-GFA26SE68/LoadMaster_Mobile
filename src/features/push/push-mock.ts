import { ApiError } from '@/data/http'

import type { PushApi } from './push-api'

/** Kho mẫu nằm trong máy, không có máy chủ nào gửi thông báo: màn Cài đặt không có mục này. */
export function mockPushApi(): PushApi {
  const unavailable = async () => {
    throw new ApiError('PUSH_UNAVAILABLE')
  }
  return { fetchEnabled: async () => false, register: unavailable, revoke: unavailable }
}
