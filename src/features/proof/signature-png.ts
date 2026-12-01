/**
 * Chữ ký người nhận thành ảnh PNG, dựng ngay bằng JavaScript: không cần module native chụp màn hình, cùng nét vẽ luôn cho cùng ảnh. Ảnh 1
 * bit xám (trắng nền, đen nét), không nén — cỡ ô ký thường gặp khoảng 40 KB, dưới trần 300 KB của máy chủ.
 */

export type Point = { readonly x: number; readonly y: number }
/** Một nét: các điểm liền nhau từ lúc đặt ngón tới lúc nhấc, theo toạ độ của ô ký. */
export type Stroke = readonly Point[]
export type PadSize = { readonly width: number; readonly height: number }

const WIDTH_PX = 900
const PEN_RADIUS_PX = 3.5

export function signaturePng(strokes: readonly Stroke[], pad: PadSize): Uint8Array {
  if (!strokes.some((stroke) => stroke.length > 0)) throw new Error('Chữ ký chưa có nét nào')
  const scale = WIDTH_PX / pad.width
  const height = Math.round(pad.height * scale)
  return encodePng(drawStrokes(strokes, scale, height), height)
}

/** Số byte một dòng điểm ảnh, gồm byte kiểu lọc ở đầu dòng (0: không lọc). */
const STRIDE = Math.ceil(WIDTH_PX / 8) + 1

/** Các dòng điểm ảnh như PNG cất: nền trắng (bit 1), nét đen (bit 0). */
function drawStrokes(strokes: readonly Stroke[], scale: number, height: number): Uint8Array {
  const rows = new Uint8Array(STRIDE * height).fill(0xff)
  for (let y = 0; y < height; y += 1) rows[y * STRIDE] = 0

  const dot = (cx: number, cy: number) => {
    const reach = Math.ceil(PEN_RADIUS_PX)
    for (let y = Math.round(cy) - reach; y <= Math.round(cy) + reach; y += 1) {
      for (let x = Math.round(cx) - reach; x <= Math.round(cx) + reach; x += 1) {
        if (x < 0 || y < 0 || x >= WIDTH_PX || y >= height) continue
        if ((x - cx) ** 2 + (y - cy) ** 2 > PEN_RADIUS_PX ** 2) continue
        const index = y * STRIDE + 1 + (x >> 3)
        rows[index] = rows[index]! & ~(0x80 >> (x & 7))
      }
    }
  }

  for (const stroke of strokes) {
    stroke.forEach((point, index) => {
      const to = { x: point.x * scale, y: point.y * scale }
      const previous = stroke[index - 1]
      const from = previous === undefined ? to : { x: previous.x * scale, y: previous.y * scale }
      const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (PEN_RADIUS_PX / 2)))
      for (let step = 0; step <= steps; step += 1) dot(from.x + ((to.x - from.x) * step) / steps, from.y + ((to.y - from.y) * step) / steps)
    })
  }
  return rows
}

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

function encodePng(rows: Uint8Array, height: number): Uint8Array {
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, WIDTH_PX)
  view.setUint32(4, height)
  header[8] = 1 // 1 bit một điểm ảnh
  header[9] = 0 // thang xám
  return concat([Uint8Array.from(SIGNATURE), chunk('IHDR', header), chunk('IDAT', storedZlib(rows)), chunk('IEND', new Uint8Array(0))])
}

const MAX_STORED_BLOCK = 65_535

/** Luồng zlib gồm các khối không nén (RFC 1951 mục 3.2.4): đủ chuẩn để mọi trình đọc PNG mở được. */
function storedZlib(data: Uint8Array): Uint8Array {
  const pieces: Uint8Array[] = [Uint8Array.from([0x78, 0x01])]
  for (let at = 0; at < data.length; at += MAX_STORED_BLOCK) {
    const block = data.subarray(at, at + MAX_STORED_BLOCK)
    const last = at + MAX_STORED_BLOCK >= data.length ? 1 : 0
    const size = block.length
    pieces.push(Uint8Array.from([last, size & 0xff, size >> 8, ~size & 0xff, (~size >> 8) & 0xff]), block)
  }
  pieces.push(uint32(adler32(data)))
  return concat(pieces)
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const body = concat([Uint8Array.from(type, (char) => char.charCodeAt(0)), data])
  return concat([uint32(data.length), body, uint32(crc32(body))])
}

function uint32(value: number): Uint8Array {
  const bytes = new Uint8Array(4)
  new DataView(bytes.buffer).setUint32(0, value)
  return bytes
}

function concat(pieces: readonly Uint8Array[]): Uint8Array {
  const joined = new Uint8Array(pieces.reduce((sum, piece) => sum + piece.length, 0))
  let at = 0
  for (const piece of pieces) {
    joined.set(piece, at)
    at += piece.length
  }
  return joined
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const ADLER_MOD = 65_521

function adler32(data: Uint8Array): number {
  let low = 1
  let high = 0
  for (const byte of data) {
    low = (low + byte) % ADLER_MOD
    high = (high + low) % ADLER_MOD
  }
  return ((high << 16) | low) >>> 0
}
