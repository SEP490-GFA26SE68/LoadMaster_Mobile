import { consecutiveOfStop, remainingOfStop, sendCodeOf } from './scan-stop'

const stopOf = (item: { stop: number | null }) => item.stop

describe('scan-stop', () => {
  test('remainingOfStop giữ kiện cùng điểm, bỏ điểm khác', () => {
    const items = [{ id: 'a', stop: 2 }, { id: 'b', stop: 1 }, { id: 'c', stop: 2 }]
    expect(remainingOfStop(items, stopOf, 2).map((item) => item.id)).toEqual(['a', 'c'])
    expect(remainingOfStop(items, stopOf, 3)).toEqual([])
  })

  test('consecutiveOfStop chỉ lấy dải cùng điểm đứng đầu hàng chờ', () => {
    const pending = [{ id: 'a', stop: 3 }, { id: 'b', stop: 3 }, { id: 'c', stop: 1 }]
    expect(consecutiveOfStop(pending, stopOf, 3).map((item) => item.id)).toEqual(['a', 'b'])
    expect(consecutiveOfStop(pending, stopOf, 1)).toEqual([])
  })

  test('sendCodeOf: quét ưu tiên QR, gõ mã ưu tiên mã của bên gửi', () => {
    const label = { qrToken: 'lm-qr', barcode: 'bar', packageCode: 'DMX-01' }
    expect(sendCodeOf(label, 'QR')).toBe('lm-qr')
    expect(sendCodeOf(label, 'CODE')).toBe('DMX-01')
    expect(sendCodeOf({ qrToken: null, barcode: 'bar', packageCode: null }, 'QR')).toBe('bar')
    expect(sendCodeOf({ qrToken: '  ', barcode: null, packageCode: null }, 'QR')).toBeUndefined()
  })
})
