import { codeOfStatus, isApiError } from '@/data/http/api-error'
import { isMockDbError } from '@/lib/mock-db/errors'

import type { TFunction } from './types'
import { vi } from './vi'

type Coded = {
  readonly code: string
  readonly params: Readonly<Record<string, unknown>>
  /** Mã HTTP của phản hồi lỗi; 0 khi không có phản hồi nào (kho mẫu, mất mạng, adapter tự từ chối). */
  readonly status: number
}

function coded(error: unknown): Coded | null {
  if (isMockDbError(error)) return { code: error.code, params: error.params, status: 0 }
  if (isApiError(error)) return { code: error.code, params: error.params, status: error.status }
  return null
}

const BRANCHES = ['apiErrors', 'backendErrors', 'dataErrors'] as const

const branchOf = (code: string) => BRANCHES.find((name) => code in vi[name]) ?? null

/** Tên các tham số trong câu của mã: máy chủ không gửi đủ thì câu đó không dùng được, màn sẽ in cả dấu ngoặc. */
function placeholdersOf(messages: Readonly<Record<string, unknown>>, code: string): string[] {
  const message = messages[code]
  return typeof message === 'string' ? [...message.matchAll(/\{(\w+)\}/g)].map(([, name]) => name as string) : []
}

const reported = new WeakSet<object>()

/**
 * Lỗi không mang mã là lỗi lập trình (hoặc máy thiếu một tính năng JavaScript mà logic chép từ web dùng): người dùng thấy câu chung,
 * còn nguyên nhân phải vào nhật ký của máy để tìm được — mỗi lỗi ghi một lần dù màn vẽ lại nhiều lần.
 */
function reportUnexpected(error: unknown): void {
  if (typeof error === 'object' && error !== null) {
    if (reported.has(error)) return
    reported.add(error)
  }
  const detail = error instanceof Error ? [error.name, error.message, error.stack ?? ''].join(' | ') : String(error)
  console.warn('[LoadMaster] lỗi không có mã:', detail)
}

/**
 * Câu cho lỗi của một lượt gọi dữ liệu, dù nguồn là kho mẫu (`MockDbError`) hay backend (`ApiError`): cả hai mang **mã + tham số**, màn
 * không cần biết lỗi đến từ đâu. Thứ tự tìm câu: `apiErrors.<mã>` (lỗi mạng, phiên, máy chủ) → `backendErrors.<mã>` (mã nghiệp vụ chỉ
 * nguồn backend có) → `dataErrors.<mã>` (mã nghiệp vụ, trùng tên giữa kho mẫu và backend) → câu chung. Mã backend chưa có câu thì hiện
 * câu của mã HTTP đó như khi phản hồi không kèm mã (`codeOfStatus` của client: 401, 403, còn lại là lỗi máy chủ), không hiện thông điệp
 * thô của máy chủ. Câu cần một tham số mà lỗi không mang thì cũng là câu chung: không màn nào in `{tên tham số}`.
 */
export function dataErrorMessage(error: unknown, t: TFunction): string {
  const known = coded(error)
  if (!known) {
    reportUnexpected(error)
    return t('dataErrors.UNKNOWN')
  }
  let code = known.code
  let branch = branchOf(code)
  if (branch === null && known.status > 0) {
    code = codeOfStatus(known.status)
    branch = branchOf(code)
  }
  if (branch === null) return t('dataErrors.UNKNOWN')
  const params = Object.fromEntries(
    Object.entries(known.params).map(([name, value]) => [name, Array.isArray(value) ? value.join(', ') : String(value)]),
  )
  if (placeholdersOf(vi[branch], code).some((name) => !(name in params))) return t('dataErrors.UNKNOWN')
  // Tham số của từng mã trùng placeholder của câu cùng mã; TFunction không suy được từ mã động.
  const translate = t as unknown as (key: string, values: Record<string, string>) => string
  return translate(`${branch}.${code}`, params)
}
