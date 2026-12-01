import { bytesOfDataUrl, dataUrlOfBytes, mimeOfDataUrl } from './data-url'

describe('ảnh dạng data URL', () => {
  const bytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 255, 7])

  test('byte → data URL → byte giữ nguyên từng byte', () => {
    const url = dataUrlOfBytes(bytes, 'image/png')
    expect(url).toBe('data:image/png;base64,iVBORwD/Bw==')
    expect(Array.from(bytesOfDataUrl(url))).toEqual(Array.from(bytes))
  })

  test('mảng dài hơn một lượt ghép chuỗi vẫn đúng', () => {
    const long = Uint8Array.from({ length: 70_001 }, (_, index) => index % 251)
    expect(Array.from(bytesOfDataUrl(dataUrlOfBytes(long, 'image/jpeg')))).toEqual(Array.from(long))
  })

  test('kiểu ảnh đọc từ chính chuỗi', () => {
    expect(mimeOfDataUrl(dataUrlOfBytes(bytes, 'image/png'))).toBe('image/png')
  })

  test('chuỗi không phải data URL base64 là lỗi, không đoán', () => {
    expect(() => bytesOfDataUrl('https://example.com/a.png')).toThrow()
    expect(() => mimeOfDataUrl('data:text/plain,abc')).toThrow()
  })
})
