/**
 * Ảnh của bằng chứng giao hàng đi trong app dưới dạng data URL: vẽ được ngay bằng `<Image>`, cất được vào tệp chờ gửi. Byte chỉ cần ở lúc
 * gửi (phần của form multipart) và lúc nhận ảnh từ máy chủ.
 */

const PATTERN = /^data:(image\/[a-z+.-]+);base64,/

/** `String.fromCharCode` nhận tham số rời: ghép từng đoạn để không tràn ngăn xếp. */
const CHUNK = 8192

function parts(dataUrl: string): { mime: string; base64: string } {
  const match = PATTERN.exec(dataUrl)
  if (match === null) throw new Error('Không phải ảnh dạng data URL base64')
  return { mime: match[1]!, base64: dataUrl.slice(match[0].length) }
}

export function dataUrlOfBytes(bytes: Uint8Array, mime: string): string {
  let binary = ''
  for (let at = 0; at < bytes.length; at += CHUNK) binary += String.fromCharCode(...bytes.subarray(at, at + CHUNK))
  return `data:${mime};base64,${btoa(binary)}`
}

export function bytesOfDataUrl(dataUrl: string): Uint8Array {
  return Uint8Array.from(atob(parts(dataUrl).base64), (char) => char.charCodeAt(0))
}

export function mimeOfDataUrl(dataUrl: string): string {
  return parts(dataUrl).mime
}
