/**
 * Bộ font của thiết kế V2.3 (như bản web): Archivo cho tiêu đề và số lớn, Be Vietnam Pro cho chữ thân, JetBrains Mono cho mã (mã chuyến,
 * biển số, mã kiện). File TTF tĩnh ở `assets/fonts/` (giấy phép OFL kèm cùng thư mục), lấy từ kho `google/fonts`:
 * - Archivo là font biến thiên; React Native không đọc trục độ rộng nên app giữ hai bản tĩnh đã cố định độ rộng như `font-stretch` của
 *   web — 600 ở độ rộng 106 % (tiêu đề thẻ, số phụ), 700 ở 112 % (tiêu đề màn, số lớn);
 * - JetBrains Mono cũng là font biến thiên: hai bản tĩnh 500 và 600;
 * - Be Vietnam Pro: ba file tĩnh 400, 500, 600 của chính dự án.
 * Mỗi file mang tên PostScript riêng (trùng tên file), vì iOS đăng ký font theo tên đó. Font nạp lúc mở app bằng `expo-font` (không cần
 * dựng lại development build); chưa nạp xong hay nạp lỗi thì chữ dùng font hệ thống.
 */
import { loadAsync } from 'expo-font'
import { useEffect, useSyncExternalStore } from 'react'
import type { TextStyle } from 'react-native'

export type FontRole = 'display' | 'text' | 'mono'

/** Độ đậm có file riêng của từng vai trò; độ đậm khác dùng file gần nhất (`fontFamilyFor`). */
const FACES = {
  display: { 600: 'ArchivoW106-SemiBold', 700: 'ArchivoW112-Bold' },
  text: { 400: 'BeVietnamPro-Regular', 500: 'BeVietnamPro-Medium', 600: 'BeVietnamPro-SemiBold' },
  mono: { 500: 'JetBrainsMono-Medium', 600: 'JetBrainsMono-SemiBold' },
} as const satisfies Record<FontRole, Partial<Record<number, string>>>

/** Bảng nạp cho `expo-font`: tên họ font (cũng là tên PostScript) → file. */
export const FONT_ASSETS = {
  'ArchivoW106-SemiBold': require('../../assets/fonts/ArchivoW106-SemiBold.ttf'),
  'ArchivoW112-Bold': require('../../assets/fonts/ArchivoW112-Bold.ttf'),
  'BeVietnamPro-Regular': require('../../assets/fonts/BeVietnamPro-Regular.ttf'),
  'BeVietnamPro-Medium': require('../../assets/fonts/BeVietnamPro-Medium.ttf'),
  'BeVietnamPro-SemiBold': require('../../assets/fonts/BeVietnamPro-SemiBold.ttf'),
  'JetBrainsMono-Medium': require('../../assets/fonts/JetBrainsMono-Medium.ttf'),
  'JetBrainsMono-SemiBold': require('../../assets/fonts/JetBrainsMono-SemiBold.ttf'),
} as const satisfies Record<string, number>

/**
 * Màn đầu chờ font tối đa chừng này (dưới splash). Bản cài nạp file trong máy nên xong ngay; dev server qua mạng chậm thì app mở với font
 * hệ thống và đổi sang font của thiết kế khi nạp xong.
 */
export const FONT_WAIT_MS = 3000

/** `waited`: chưa nạp xong nhưng đã hết thời gian chờ — app không giữ splash nữa. */
export type FontState = 'loading' | 'waited' | 'loaded' | 'failed'

let state: FontState = 'loading'
let started: Promise<void> | null = null
const listeners = new Set<() => void>()

function setState(next: FontState) {
  if (state === next) return
  state = next
  listeners.forEach((listener) => listener())
}

/** Nạp bộ font của app, một lần cho cả app (gọi lại trả cùng lời hứa). Không bao giờ từ chối: nạp lỗi thì chữ ở lại font hệ thống. */
export function loadAppFonts(): Promise<void> {
  if (started !== null) return started
  const timer = setTimeout(() => {
    if (state === 'loading') setState('waited')
  }, FONT_WAIT_MS)
  started = loadAsync(FONT_ASSETS)
    .then(() => setState('loaded'))
    .catch((error: unknown) => {
      console.warn('[LoadMaster] fonts failed to load, using system fonts:', error)
      setState('failed')
    })
    .finally(() => clearTimeout(timer))
  return started
}

export function fontState(): FontState {
  return state
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Font đã nạp xong chưa; vẽ lại khi trạng thái đổi. Chỗ vẽ chữ trước khi font nạp xong dùng hook này để đổi font khi font về. */
export function useFontsLoaded(): boolean {
  return useSyncExternalStore(subscribe, fontState, fontState) === 'loaded'
}

/** Cho luồng sẵn sàng của app (`useAppReady`): bắt đầu nạp font, trả `true` khi đã nạp xong, nạp lỗi hoặc hết thời gian chờ. */
export function useAppFontsSettled(): boolean {
  useEffect(() => {
    void loadAppFonts()
  }, [])
  return useSyncExternalStore(subscribe, fontState, fontState) !== 'loading'
}

/** Độ đậm dạng số của một giá trị `fontWeight` (vắng là 400). */
export function numericWeight(weight: TextStyle['fontWeight']): number {
  if (typeof weight === 'number') return weight
  switch (weight) {
    case undefined:
    case 'normal':
    case 'regular':
    case 'condensed':
      return 400
    case 'bold':
    case 'condensedBold':
      return 700
    case 'thin':
      return 100
    case 'ultralight':
      return 200
    case 'light':
      return 300
    case 'medium':
      return 500
    case 'semibold':
      return 600
    case 'heavy':
      return 800
    case 'black':
      return 900
    default:
      return Number(weight)
  }
}

/**
 * Họ font của một vai trò ở độ đậm gần nhất có file (hai file cách đều thì lấy file đậm hơn). `undefined` khi font chưa nạp xong hay nạp
 * lỗi: chữ rơi về font hệ thống thay vì báo lỗi "font chưa nạp".
 */
export function fontFamilyFor(role: FontRole, weight: TextStyle['fontWeight']): string | undefined {
  if (state !== 'loaded') return undefined
  const target = numericWeight(weight)
  const faces: Partial<Record<number, string>> = FACES[role]
  let best: number | undefined
  for (const key of Object.keys(faces)) {
    const candidate = Number(key)
    if (best === undefined) {
      best = candidate
      continue
    }
    const distance = Math.abs(candidate - target)
    const bestDistance = Math.abs(best - target)
    if (distance < bestDistance || (distance === bestDistance && candidate > best)) best = candidate
  }
  return best === undefined ? undefined : faces[best]
}

/** Như `fontFamilyFor`, kèm vẽ lại khi font nạp xong — cho chỗ vẽ chữ không qua `AppText` (ô nhập, logo, thanh tab). */
export function useFontFamily(role: FontRole, weight: TextStyle['fontWeight']): string | undefined {
  const loaded = useFontsLoaded()
  return loaded ? fontFamilyFor(role, weight) : undefined
}
