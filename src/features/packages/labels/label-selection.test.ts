import { MAX_LABELS } from '../packages-model'

import { toggleSelected } from './label-selection'

/* Các kiện đã chọn để in nhãn, theo thứ tự chọn. */

test('chạm lần đầu chọn, chạm lần nữa bỏ chọn', () => {
  expect(toggleSelected([], '7')).toEqual(['7'])
  expect(toggleSelected(['7', '8'], '9')).toEqual(['7', '8', '9'])
  expect(toggleSelected(['7', '8', '9'], '8')).toEqual(['7', '9'])
})

test('đã đủ một lần in thì không chọn thêm, vẫn bỏ chọn được', () => {
  const full = Array.from({ length: MAX_LABELS }, (_, index) => String(index))
  expect(toggleSelected(full, 'x')).toBe(full)
  expect(toggleSelected(full, '0')).toHaveLength(MAX_LABELS - 1)
})
