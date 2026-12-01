import { createTranslator, type Locale } from '@/lib/i18n'
import { readStored, writeStored } from '@/lib/storage'
import { createStoredPreference, useStoredPreference } from '@/lib/stored-preference'

import { registerPushToken, revokePushToken } from './push-api'
import { devicePushToken, forgetDevicePush } from './push-device'

/*
 * Máy này đang nhận thông báo đẩy của ai. Lựa chọn bật / tắt là của máy, mặc định tắt: quyền thông báo chỉ được hỏi khi người dùng tự bật ở
 * Cài đặt. Token đã đăng ký giữ cả trong kho của máy, để lần đăng xuất sau khi mở lại app vẫn bỏ được máy này.
 */

export type PushOutcome = 'ok' | 'denied' | 'unavailable' | 'failed'

const TOKEN_KEY = 'pushToken'

const preference = createStoredPreference<'on' | 'off'>('pushNotifications', ['on', 'off'], 'off')

export const usePushPreference = () => useStoredPreference(preference)

/** `undefined`: chưa đọc kho của máy. */
let registered: string | null | undefined
/** Lượt đăng ký đang chờ máy chủ trả lời. */
let pending = 0
/** Tăng mỗi lần bỏ máy: lượt đăng ký bắt đầu trước đó không được ghi lại token. */
let round = 0

;(globalThis as { resetPushForTest?: () => void }).resetPushForTest = () => {
  registered = undefined
  pending = 0
  round += 1
}

async function register(locale: Locale, ask: boolean): Promise<PushOutcome> {
  const started = round
  if (registered === undefined) {
    const stored = await readStored(TOKEN_KEY)
    registered ??= stored.ok ? stored.value : null
  }
  const device = await devicePushToken(createTranslator(locale)('settings.push.title'), ask)
  if ('error' in device) return device.error
  if (round !== started) return 'failed'
  pending += 1
  const accepted = await registerPushToken(device.token, locale).then(
    () => true,
    () => false,
  )
  if (round !== started) return 'failed'
  pending -= 1
  if (!accepted) return 'failed'
  registered = device.token
  await writeStored(TOKEN_KEY, device.token)
  return 'ok'
}

/** Người dùng bật ở Cài đặt: hỏi quyền rồi đăng ký. Không đăng ký được thì lựa chọn vẫn là tắt. */
export async function enablePush(locale: Locale): Promise<PushOutcome> {
  const outcome = await register(locale, true)
  if (outcome === 'ok') await preference.set('on')
  return outcome
}

/** Đăng ký lại cho người đang đăng nhập (mở app, đổi người, đổi ngôn ngữ); không bao giờ hỏi quyền. */
export function syncPush(locale: Locale): Promise<PushOutcome> {
  return register(locale, false)
}

export async function disablePush(): Promise<void> {
  const leaving = leavePush()
  await preference.set('off')
  await leaving
}

/**
 * Bỏ máy này khỏi thông báo của người đang đăng nhập. Lệnh gửi đi ngay trong phần chạy đồng bộ, nên đăng xuất gọi hàm này **trước** khi đóng
 * phiên. Không báo được máy chủ, hay đang đăng ký dở, thì máy tự thôi nhận. Không bao giờ ném.
 */
export async function leavePush(): Promise<void> {
  const token = registered ?? null
  const unsettled = pending > 0
  registered = null
  pending = 0
  round += 1
  if (token === null && !unsettled) return
  const revoked =
    token !== null &&
    revokePushToken(token).then(
      () => true,
      () => false,
    )
  await writeStored(TOKEN_KEY, null)
  if (!(await revoked) || unsettled) await forgetDevicePush()
}
