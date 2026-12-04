import { useQuery } from '@tanstack/react-query'

import { fetchPushEnabled } from './push-api'
import { pushSupported } from './push-device'

/** Máy chủ có gửi thông báo đẩy không — chỉ hỏi khi bản app này nhận được thông báo đẩy. */
export function usePushEnabledQuery() {
  return useQuery({
    queryKey: ['push', 'enabled'],
    queryFn: fetchPushEnabled,
    enabled: pushSupported(),
    staleTime: 5 * 60_000,
  })
}
