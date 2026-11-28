/**
 * Hợp đồng giữa app và bản nhúng khung 3D kho của web (`src/embed/position` của web, chép thành `position-embed.generated.ts`): app gọi
 * `window.__lmEmbed(lệnh)` trong WebView, trang báo lại bằng `ReactNativeWebView.postMessage(JSON)`. Dạng lệnh và sự kiện phải khớp
 * `embed-command.ts` / `embed-events.ts` của web.
 */
import type { Locale } from '@/lib/i18n'

/** Nguồn của khung: phiên xếp / phương án thô của máy chủ, hoặc chuyến + revision của kho mẫu. Trang tự dựng cảnh từ đó. */
export type EmbedSource =
  | { readonly kind: 'server'; readonly session: unknown }
  | { readonly kind: 'mock'; readonly trip: unknown; readonly revision: unknown; readonly vehicleBodyStyle?: string }

export type EmbedCommand = {
  readonly kind: 'render'
  readonly locale: Locale
  /** `loading`: kiện đang xếp sáng lên, kiện bước sau ẩn; `preview`: cả phương án, chạm kiện để chọn. */
  readonly mode: 'loading' | 'preview'
  readonly source: EmbedSource
  readonly currentId: string | null
  readonly leftOutIds: readonly string[]
  readonly selectedId: string | null
}

export type EmbedUnavailableReason = 'webgl' | 'context-lost' | 'scene' | 'error'

export type EmbedEvent =
  | { readonly kind: 'ready' }
  | { readonly kind: 'shown' }
  | { readonly kind: 'select'; readonly id: string | null }
  | { readonly kind: 'unavailable'; readonly reason: EmbedUnavailableReason }

/** Lý do khung 3D nhường chỗ cho sơ đồ 2D: bốn lý do của trang, cộng quá giờ chờ khung hình đầu và WebView không tải / chết. */
export type Warehouse3DFailure = EmbedUnavailableReason | 'timeout' | 'load'

/** Chờ khung hình đầu (`shown`) tối đa chừng này kể từ lúc gắn WebView, quá thì về 2D. */
export const FALLBACK_TIMEOUT_MS = 15_000

const REASONS: readonly unknown[] = ['webgl', 'context-lost', 'scene', 'error'] satisfies readonly EmbedUnavailableReason[]

/** `<` và hai ký tự xuống dòng của Unicode (U+2028, U+2029); dựng bằng mã số để file nguồn không chứa ký tự xuống dòng lạ. */
const UNSAFE_IN_SCRIPT = new RegExp(`[<${String.fromCharCode(0x2028, 0x2029)}]`, 'g')

const escapeOf = (char: string) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`

/**
 * Câu lệnh tiêm vào trang. Các ký tự của `UNSAFE_IN_SCRIPT` viết bằng mã `\u…` trong JSON: dữ liệu (tên kiện, ghi chú) không thể đóng thẻ
 * hay cắt câu lệnh, `JSON.parse` vẫn đọc ra đúng chữ.
 */
export function commandScript(command: EmbedCommand): string {
  return `window.__lmEmbed(${JSON.stringify(command).replace(UNSAFE_IN_SCRIPT, escapeOf)});true;`
}

/** Đọc một tin của trang; tin sai dạng (JSON hỏng, loại lạ, lý do lạ, `select` thiếu `id`) là `null`. */
export function parseEmbedEvent(data: string): EmbedEvent | null {
  let value: unknown
  try {
    value = JSON.parse(data)
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) return null
  const event = value as Record<string, unknown>
  switch (event.kind) {
    case 'ready':
      return { kind: 'ready' }
    case 'shown':
      return { kind: 'shown' }
    case 'select':
      return event.id === null || typeof event.id === 'string' ? { kind: 'select', id: event.id } : null
    case 'unavailable':
      return REASONS.includes(event.reason) ? { kind: 'unavailable', reason: event.reason as EmbedUnavailableReason } : null
    default:
      return null
  }
}
