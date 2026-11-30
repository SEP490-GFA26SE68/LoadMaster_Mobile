import type { Locale } from '@/lib/i18n'
import { hasNativeModule } from '@/lib/native-module'

type SpeechApi = {
  speak(phrase: string, options: { language: string; rate: number }): void
  stop(): void
}

let cached: SpeechApi | null | undefined

/** Bản dev client dựng trước khi thêm `expo-speech`: HUD chạy, không loa, không lỗi; `pnpm android` lại thì có TTS. */
function speech(): SpeechApi | null {
  if (cached !== undefined) return cached
  if (!hasNativeModule('ExpoSpeech')) {
    cached = null
    return cached
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- chỉ khi native đã có, hoặc Jest mock
    cached = require('expo-speech') as SpeechApi
  } catch {
    cached = null
  }
  return cached
}

export function hasGuidanceVoice(): boolean {
  return speech() !== null
}

/** Gói TTS của máy (`expo-speech`): tách file để test mock `speak` / `stop` mà không dựng màn. */
export function speakGuidance(phrase: string, locale: Locale): void {
  const api = speech()
  if (api === null) return
  try {
    api.stop()
    api.speak(phrase, { language: locale === 'en' ? 'en-US' : 'vi-VN', rate: 0.95 })
  } catch {
    cached = null
  }
}

export function stopGuidanceVoice(): void {
  try {
    speech()?.stop()
  } catch {
    cached = null
  }
}
