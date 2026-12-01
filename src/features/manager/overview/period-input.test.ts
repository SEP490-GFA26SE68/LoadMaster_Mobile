import { parsePeriodDate, parsePeriod, periodDateText } from './period-input'

describe('ngày gõ tay của kỳ tuỳ chọn', () => {
  test.each([
    ['01/09/2026', '2026-09-01'],
    [' 1/9/2026 ', '2026-09-01'],
    ['1.9.2026', '2026-09-01'],
    ['01-09-2026', '2026-09-01'],
    ['29/02/2028', '2028-02-29'],
  ])('"%s" là ngày %s', (text, iso) => {
    expect(parsePeriodDate(text)).toBe(iso)
  })

  test.each(['', '2026-09-01', '31/02/2026', '29/02/2026', '00/01/2026', '12/13/2026', '1/9/26', 'mai'])('"%s" không phải ngày', (text) => {
    expect(parsePeriodDate(text)).toBeNull()
  })

  test('điền sẵn ô từ ngày của kỳ', () => {
    expect(periodDateText('2026-09-01')).toBe('01/09/2026')
  })
})

describe('kỳ tuỳ chọn', () => {
  test('hai đầu hợp lệ thì có khoảng ngày, một ngày cũng là một kỳ', () => {
    expect(parsePeriod('01/09/2026', '14/09/2026')).toEqual({ range: { from: '2026-09-01', to: '2026-09-14' } })
    expect(parsePeriod('14/09/2026', '14/09/2026')).toEqual({ range: { from: '2026-09-14', to: '2026-09-14' } })
  })

  test('ô nào sai thì nói ở ô đó', () => {
    expect(parsePeriod('31/02/2026', '')).toEqual({ errors: { from: 'invalid', to: 'invalid' } })
    expect(parsePeriod('01/09/2026', '40/09/2026')).toEqual({ errors: { to: 'invalid' } })
  })

  test('ngày đầu sau ngày cuối thì không tự đảo', () => {
    expect(parsePeriod('14/09/2026', '01/09/2026')).toEqual({ errors: { to: 'reversed' } })
  })

  test('tối đa 366 ngày tính cả hai đầu, như máy chủ', () => {
    expect(parsePeriod('01/01/2028', '31/12/2028')).toEqual({ range: { from: '2028-01-01', to: '2028-12-31' } })
    expect(parsePeriod('01/01/2028', '01/01/2029')).toEqual({ errors: { to: 'tooLong' } })
  })
})
