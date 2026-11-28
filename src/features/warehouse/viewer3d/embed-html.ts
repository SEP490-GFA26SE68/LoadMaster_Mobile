import { EMBED_CSS, EMBED_JS } from './position-embed.generated'

/** `html, body, #root` cao trọn WebView, không lề, nền tối của khung 3D (`--canvas-1` của web) để `h-full` của khung có chỗ. */
const PAGE_CSS = 'html,body,#root{height:100%;margin:0;padding:0;overflow:hidden}body{background:var(--canvas-1,#031f29)}'

/**
 * Trang của WebView: bản nhúng chèn thẳng vào thẻ, không tải gì qua mạng (kho mạng yếu). Dựng một lần ở cấp module — bản nhúng dài vài MB,
 * không nối lại mỗi lần vẽ.
 */
const PAGE = [
  '<!doctype html><html><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">',
  `<style>${EMBED_CSS}${PAGE_CSS}</style></head>`,
  `<body><div id="root"></div><script>${EMBED_JS}</script></body></html>`,
].join('')

export function embedHtml(): string {
  return PAGE
}
