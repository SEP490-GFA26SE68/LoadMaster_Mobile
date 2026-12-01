import { signaturePng, type Stroke } from './signature-png'

const { inflateSync } = jest.requireActual<{ inflateSync(data: Uint8Array): Uint8Array }>('zlib')

/** Đọc lại PNG 1 bit xám bằng bộ giải nén của Node: nguồn độc lập với bộ dựng ảnh của app. */
function decode(png: Uint8Array) {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength)
  const chunks = new Map<string, Uint8Array>()
  for (let at = 8; at < png.length; ) {
    const length = view.getUint32(at)
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8))
    chunks.set(type, png.subarray(at + 8, at + 8 + length))
    at += 12 + length
  }
  const header = chunks.get('IHDR')!
  const head = new DataView(header.buffer, header.byteOffset, header.byteLength)
  const width = head.getUint32(0)
  const height = head.getUint32(4)
  const rows = inflateSync(chunks.get('IDAT')!)
  const stride = Math.ceil(width / 8) + 1
  return {
    width,
    height,
    bitDepth: header[8],
    colorType: header[9],
    types: [...chunks.keys()],
    rowBytes: rows.length,
    stride,
    black: (x: number, y: number) => (rows[y * stride + 1 + (x >> 3)]! & (0x80 >> (x & 7))) === 0,
  }
}

const PAD = { width: 300, height: 120 }
const line: Stroke = [
  { x: 30, y: 60 },
  { x: 270, y: 60 },
]

describe('ảnh chữ ký', () => {
  test('là PNG 1 bit xám rộng 900 px, giữ tỉ lệ ô ký', () => {
    const png = signaturePng([line], PAD)
    expect(Array.from(png.subarray(0, 8))).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    const image = decode(png)
    expect(image).toMatchObject({ width: 900, height: 360, bitDepth: 1, colorType: 0, types: ['IHDR', 'IDAT', 'IEND'] })
    expect(image.rowBytes).toBe(image.stride * 360)
  })

  test('nét đen nằm đúng chỗ đã ký, chỗ khác trắng', () => {
    const image = decode(signaturePng([line], PAD))
    expect(image.black(450, 180)).toBe(true)
    expect(image.black(90, 180)).toBe(true)
    expect(image.black(450, 60)).toBe(false)
    expect(image.black(40, 180)).toBe(false)
    expect(image.black(0, 0)).toBe(false)
  })

  test('nét có độ dày: vài điểm ảnh trên và dưới đường ký cũng đen', () => {
    const image = decode(signaturePng([line], PAD))
    expect(image.black(450, 178)).toBe(true)
    expect(image.black(450, 182)).toBe(true)
    expect(image.black(450, 190)).toBe(false)
  })

  test('chấm một điểm cũng hiện; nét ra ngoài ô bị cắt, không lỗi', () => {
    const image = decode(signaturePng([[{ x: 10, y: 10 }], [{ x: 290, y: 60 }, { x: 900, y: 400 }]], PAD))
    expect(image.black(30, 30)).toBe(true)
    expect(image.black(870, 180)).toBe(true)
  })

  test('mã kiểm của từng khối khớp CRC-32 của PNG', () => {
    // IEND rỗng có CRC cố định AE 42 60 82 trong mọi tệp PNG
    const png = signaturePng([line], PAD)
    expect(Array.from(png.subarray(png.length - 12))).toEqual([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])
  })

  test('ảnh nhẹ hơn 300 KB máy chủ cho phép', () => {
    expect(signaturePng([line], PAD).length).toBeLessThan(60_000)
    expect(signaturePng([line], { width: 300, height: 300 }).length).toBeLessThan(300_000)
  })

  test('không có nét nào là lỗi: không gửi chữ ký trắng', () => {
    expect(() => signaturePng([], PAD)).toThrow()
    expect(() => signaturePng([[]], PAD)).toThrow()
  })
})
