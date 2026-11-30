import { hasNativeModule } from '@/lib/native-module'

type LocalAuthentication = typeof import('expo-local-authentication')

/**
 * Máy trả lời thế nào: xác nhận được; người dùng hay máy bỏ dở (không phải lỗi, hỏi lại được); máy không còn khoá màn hình nào để hỏi; hoặc
 * không xác nhận được (sai nhiều lần, máy lỗi).
 */
export type DeviceAnswer = 'ok' | 'cancelled' | 'unavailable' | 'failed'

const CANCELLED = new Set(['user_cancel', 'app_cancel', 'system_cancel', 'user_fallback'])
const UNAVAILABLE = new Set(['not_enrolled', 'passcode_not_set', 'not_available'])

/** Bản cài dựng trước khi thêm gói (dev client cũ) thì không có phần native: app không có khoá, `pnpm android` lại là có. */
export function supportsDeviceLock(): boolean {
  return hasNativeModule('ExpoLocalAuthentication')
}

function native(): LocalAuthentication | null {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- gói ném lúc tải khi bản cài thiếu phần native
  return supportsDeviceLock() ? (require('expo-local-authentication') as LocalAuthentication) : null
}

/** Máy có đặt khoá màn hình (mã PIN, hình vẽ, vân tay, khuôn mặt) không. */
export async function hasDeviceLock(): Promise<boolean> {
  const lock = native()
  if (lock === null) return false
  try {
    return (await lock.getEnrolledLevelAsync()) !== lock.SecurityLevel.NONE
  } catch {
    return false
  }
}

/** Hỏi người cầm máy bằng vân tay, khuôn mặt, hoặc mã của máy khi hai cách kia không dùng được. */
export async function askDevice(text: { readonly message: string; readonly cancel: string }): Promise<DeviceAnswer> {
  const lock = native()
  if (lock === null) return 'unavailable'
  try {
    const result = await lock.authenticateAsync({ promptMessage: text.message, cancelLabel: text.cancel, disableDeviceFallback: false })
    if (result.success) return 'ok'
    if (CANCELLED.has(result.error)) return 'cancelled'
    return UNAVAILABLE.has(result.error) ? 'unavailable' : 'failed'
  } catch {
    return 'failed'
  }
}
