import { createFormatter } from '@/lib/format'

import { decimalText, percentText } from './payroll-number'

const vi = createFormatter('vi-VN')
const en = createFormatter('en-US')

test.each([
  [15, '15', '15'],
  [15.5, '15,5', '15.5'],
  [15.25, '15,25', '15.25'],
  [0.1, '0,1', '0.1'],
  [0, '0', '0'],
])('%d giữ đúng phần lẻ đã lưu', (value, expectedVi, expectedEn) => {
  expect(decimalText(vi, value)).toBe(expectedVi)
  expect(percentText(en, value)).toBe(`${expectedEn}%`)
})
