import { splitAffix } from './split-affix'

describe('splitAffix', () => {
  it('tách tiền đồng của vi (đơn vị sau số, khoảng trắng không ngắt)', () => {
    expect(splitAffix('13.088.000 ₫')).toEqual({ prefix: '', number: '13.088.000', suffix: '₫' })
  })

  it('tách tiền đồng của en (ký hiệu trước số)', () => {
    expect(splitAffix('₫13,088,000')).toEqual({ prefix: '₫', number: '13,088,000', suffix: '' })
  })

  it('giữ phần thập phân trong số', () => {
    expect(splitAffix('1.947,5 kg')).toEqual({ prefix: '', number: '1.947,5', suffix: 'kg' })
    expect(splitAffix('36.6 km')).toEqual({ prefix: '', number: '36.6', suffix: 'km' })
  })

  it('giữ dấu âm', () => {
    expect(splitAffix('-500.000 ₫')).toEqual({ prefix: '', number: '-500.000', suffix: '₫' })
  })

  it('số không đơn vị và chuỗi không có chữ số', () => {
    expect(splitAffix('6')).toEqual({ prefix: '', number: '6', suffix: '' })
    expect(splitAffix('—')).toEqual({ prefix: '', number: '—', suffix: '' })
  })
})
