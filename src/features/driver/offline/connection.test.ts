import { ApiError } from '@/data/http'

import { connectionLost, replayOutcome } from './connection'

/* Lỗi nào là "mất mạng, gửi sau", lỗi nào là máy chủ đã từ chối, lỗi nào nghĩa là việc đã xong từ trước. */

test.each([
  ['không tới được máy chủ', new ApiError('NETWORK_ERROR'), true],
  ['quá giờ', new ApiError('TIMEOUT'), true],
  ['cổng trước máy chủ lỗi', new ApiError('SERVER_ERROR', { status: 502 }), true],
  ['máy chủ đang khởi động', new ApiError('SERVER_ERROR', { status: 503 }), true],
  ['gọi quá dày', new ApiError('SERVER_ERROR', { status: 429 }), true],
  ['máy chủ ném lỗi', new ApiError('SERVER_ERROR', { status: 500 }), false],
  ['từ chối không kèm mã', new ApiError('SERVER_ERROR', { status: 409 }), false],
  ['lỗi nghiệp vụ', new ApiError('STOP_NOT_ARRIVED', { status: 400 }), false],
  ['lỗi của app', new Error('x'), false],
])('%s', (_name, error, expected) => {
  expect(connectionLost(error)).toBe(expected)
})

const UNLOAD = { kind: 'unload', packageId: 1, label: 'A', method: 'CODE' } as const
const MANUAL = { kind: 'manual', packageId: 1, label: 'A', reason: 'LABEL_DAMAGED', note: null } as const

test.each([
  ['kiện đã dỡ từ trước', UNLOAD, new ApiError('PACKAGE_ALREADY_UNLOADED', { status: 409 }), 'done'],
  ['xác nhận tay kiện đã dỡ', MANUAL, new ApiError('PACKAGE_ALREADY_UNLOADED', { status: 409 }), 'done'],
  ['báo đến điểm đã xong', { kind: 'arrive' } as const, new ApiError('DELIVERY_STOP_ALREADY_COMPLETED', { status: 409 }), 'done'],
  ['hoàn tất điểm đã xong', { kind: 'complete' } as const, new ApiError('DELIVERY_STOP_ALREADY_COMPLETED', { status: 409 }), 'done'],
  ['hoàn tất khi không còn điểm nào', { kind: 'complete' } as const, new ApiError('NO_PENDING_DELIVERY_STOP', { status: 404 }), 'done'],
  ['mất mạng', UNLOAD, new ApiError('NETWORK_ERROR'), 'later'],
  ['máy chủ đang xử lý lượt trước', UNLOAD, new ApiError('REQUEST_IN_PROGRESS', { status: 409 }), 'later'],
  ['phiên đăng nhập hết', UNLOAD, new ApiError('UNAUTHENTICATED', { status: 401 }), 'later'],
  ['công ty bị khoá', UNLOAD, new ApiError('SUBSCRIPTION_EXPIRED', { status: 403 }), 'later'],
  ['kiện không thuộc điểm', UNLOAD, new ApiError('PACKAGE_NOT_AT_STOP', { status: 400 }), 'failed'],
  ['điểm đã xong mà dỡ kiện', UNLOAD, new ApiError('DELIVERY_STOP_ALREADY_COMPLETED', { status: 409 }), 'failed'],
  ['máy chủ ném lỗi', UNLOAD, new ApiError('SERVER_ERROR', { status: 500 }), 'failed'],
])('gửi lại: %s', (_name, command, error, expected) => {
  expect(replayOutcome(command, error)).toBe(expected)
})
