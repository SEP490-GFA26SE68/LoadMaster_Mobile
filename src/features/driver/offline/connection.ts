import { ACCOUNT_LOCK_CODES, isApiError } from '@/data/http'

import type { StopCommand } from './outbox-model'

/** Cổng trước máy chủ, máy chủ đang khởi động hoặc quá tải: yêu cầu chưa chắc đã tới nơi xử lý. */
const UNREACHABLE_STATUSES: readonly number[] = [408, 429, 502, 503, 504]

/** Chưa nói chuyện được với máy chủ — khác với máy chủ đã trả lời "không". */
export function connectionLost(error: unknown): boolean {
  if (!isApiError(error)) return false
  return error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT' || UNREACHABLE_STATUSES.includes(error.status)
}

/** Mã nói việc này đã xong từ trước (máy khác, hoặc lượt gửi trước mất phản hồi): coi như đã gửi. */
const DONE_CODES: Readonly<Partial<Record<StopCommand['kind'], readonly string[]>>> = {
  arrive: ['DELIVERY_STOP_ALREADY_COMPLETED'],
  unload: ['PACKAGE_ALREADY_UNLOADED'],
  manual: ['PACKAGE_ALREADY_UNLOADED'],
  complete: ['DELIVERY_STOP_ALREADY_COMPLETED', 'NO_PENDING_DELIVERY_STOP'],
}

/** Chưa phải lúc: chờ lượt trước xong, đăng nhập lại, hoặc công ty được mở khoá. */
const LATER_CODES: readonly string[] = ['REQUEST_IN_PROGRESS', 'UNAUTHENTICATED', ...ACCOUNT_LOCK_CODES]

/** Một lần gửi lại không thành: đã xong từ trước, để lần sau, hay máy chủ từ chối hẳn (tài xế quyết). */
export function replayOutcome(command: StopCommand, error: unknown): 'done' | 'later' | 'failed' {
  if (connectionLost(error)) return 'later'
  if (!isApiError(error)) return 'failed'
  if (DONE_CODES[command.kind]?.includes(error.code)) return 'done'
  return LATER_CODES.includes(error.code) ? 'later' : 'failed'
}
