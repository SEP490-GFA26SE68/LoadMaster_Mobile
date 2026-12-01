import { bytesOfDataUrl, dataUrlOfBytes } from './data-url'
import { canSaveProof, EMPTY_DRAFT, proofParts, type ProofFilePart } from './proof-model'

const PHOTO = dataUrlOfBytes(Uint8Array.from([0xff, 0xd8, 1]), 'image/jpeg')
const SIGNATURE = dataUrlOfBytes(Uint8Array.from([0x89, 0x50, 2]), 'image/png')

describe('bản nháp bằng chứng giao hàng', () => {
  test('lưu được khi có ít nhất một ảnh hoặc chữ ký; chỉ có tên người nhận thì chưa', () => {
    expect(canSaveProof(EMPTY_DRAFT)).toBe(false)
    expect(canSaveProof({ ...EMPTY_DRAFT, recipientName: 'Chị Hoa' })).toBe(false)
    expect(canSaveProof({ ...EMPTY_DRAFT, photos: [PHOTO] })).toBe(true)
    expect(canSaveProof({ ...EMPTY_DRAFT, signature: SIGNATURE })).toBe(true)
  })

  test('phần gửi đi theo đúng tên máy chủ nhận, ảnh giữ thứ tự chụp', async () => {
    const parts = proofParts({ photos: [PHOTO, PHOTO], signature: SIGNATURE, recipientName: '  Chị Hoa ' })
    expect(parts.map(([name, value]) => [name, typeof value === 'string' ? value : `${value.name} ${value.type}`])).toEqual([
      ['photos', 'photo-1.jpg image/jpeg'],
      ['photos', 'photo-2.jpg image/jpeg'],
      ['signature', 'signature.png image/png'],
      ['recipientName', 'Chị Hoa'],
    ])
    const signature = parts[2]![1] as ProofFilePart
    expect(Array.from(await signature.bytes())).toEqual(Array.from(bytesOfDataUrl(SIGNATURE)))
  })

  test('không ký, không ghi tên thì không có phần đó', () => {
    const parts = proofParts({ photos: [PHOTO], signature: null, recipientName: '   ' })
    expect(parts.map(([name]) => name)).toEqual(['photos'])
  })
})
