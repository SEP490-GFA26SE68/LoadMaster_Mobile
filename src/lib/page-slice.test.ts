import { pageOfIndex, pageSlice } from './page-slice'

const items = Array.from({ length: 23 }, (_, index) => index + 1)

test('mỗi trang 10 kiện, trang cuối lấy phần còn lại', () => {
  expect(pageSlice(items, 1)).toMatchObject({ items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], page: 1, pages: 3, from: 1, to: 10, total: 23 })
  expect(pageSlice(items, 3)).toMatchObject({ items: [21, 22, 23], page: 3, from: 21, to: 23 })
})

test('trang xin vượt quá trang cuối thì về trang cuối; danh sách rỗng là trang 1', () => {
  expect(pageSlice(items.slice(0, 12), 3)).toMatchObject({ page: 2, pages: 2, items: [11, 12] })
  expect(pageSlice([], 4)).toMatchObject({ items: [], page: 1, pages: 1, from: 0, to: 0, total: 0 })
  expect(pageSlice(items, 0).page).toBe(1)
})

test('trang của một vị trí trong danh sách', () => {
  expect(pageOfIndex(0)).toBe(1)
  expect(pageOfIndex(9)).toBe(1)
  expect(pageOfIndex(10)).toBe(2)
  expect(pageOfIndex(-1)).toBe(1)
})
