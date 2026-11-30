import { labelFileName } from './label-file'

/* Tên tệp PDF nhãn: ghi vào bộ nhớ đệm và hiện ở hộp chia sẻ, nên chỉ chữ không dấu, số, gạch. */

test('mã kiện, mã chuyến thành tên tệp', () => {
  expect(labelFileName('PKG-001-07')).toBe('nhan-PKG-001-07.pdf')
  expect(labelFileName('TRIP-2026-0914')).toBe('nhan-TRIP-2026-0914.pdf')
})

test('dấu tiếng Việt, khoảng trắng, gạch chéo và chấm không lọt vào tên tệp', () => {
  expect(labelFileName('Đơn 12/a..b')).toBe('nhan-Don-12-a-b.pdf')
})

test('mã không còn chữ nào thì vẫn có tên tệp', () => {
  expect(labelFileName('///')).toBe('nhan.pdf')
})
