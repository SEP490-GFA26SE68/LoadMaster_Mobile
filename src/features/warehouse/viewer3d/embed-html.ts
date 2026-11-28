import { OPENING_ID } from './embed-bridge'
import { EMBED_CSS, EMBED_JS } from './position-embed.generated'

/**
 * `html, body, #root` cao trọn WebView, không lề, nền tối của khung 3D (`--canvas-1` của web) để `h-full` của khung có chỗ. Dòng "Đang mở
 * khung 3D…" phủ giữa trang, trên khung vẽ, không nhận chạm; màu là `skyText2` của app.
 */
const PAGE_CSS = [
  'html,body,#root{height:100%;margin:0;padding:0;overflow:hidden}body{background:var(--canvas-1,#031f29)}',
  `#${OPENING_ID}{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;padding:16px;`,
  'pointer-events:none;color:rgba(231,252,253,0.72);font:400 16px/24px system-ui,sans-serif;text-align:center}',
].join('')

/** Phần trước và sau dòng "Đang mở khung 3D…": dựng một lần ở cấp module — bản nhúng dài vài MB, không nối lại mỗi lần vẽ. */
const PAGE_HEAD = [
  '<!doctype html><html><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">',
  `<style>${EMBED_CSS}${PAGE_CSS}</style></head>`,
  `<body><div id="root"></div><div id="${OPENING_ID}">`,
].join('')
const PAGE_TAIL = `</div><script>${EMBED_JS}</script></body></html>`

/** Ký tự đặc biệt của HTML và mọi ký tự ngoài ASCII in được: viết bằng mã `&#x…;` để trang thuần ASCII như bản nhúng. */
const NEEDS_ENTITY = /[^\x20-\x7e]|[&<>\x22\x27]/gu

const entityOf = (char: string) => `&#x${(char.codePointAt(0) ?? 0).toString(16)};`

const pages = new Map<string, string>()

/**
 * Trang của WebView: bản nhúng chèn thẳng vào thẻ, không tải gì qua mạng (kho mạng yếu). Dòng `opening` nằm trong trang, nên hiện ngay cả
 * khi trang còn đang đọc bản nhúng và luôn ở trên khung vẽ của trang. Mỗi câu (mỗi ngôn ngữ) dựng trang một lần.
 */
export function embedHtml(opening: string): string {
  let page = pages.get(opening)
  if (page === undefined) {
    page = `${PAGE_HEAD}${opening.replace(NEEDS_ENTITY, entityOf)}${PAGE_TAIL}`
    pages.set(opening, page)
  }
  return page
}
