import { listWindow, shownToInclude } from './page-slice'

const items = Array.from({ length: 23 }, (_, index) => index + 1)

test('lúc mở hiện 10 kiện, còn kiện thì hasMore', () => {
  expect(listWindow(items, 10)).toMatchObject({ items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], shown: 10, total: 23, hasMore: true })
  expect(listWindow(items, 20)).toMatchObject({ items: items.slice(0, 20), shown: 20, hasMore: true })
  expect(listWindow(items, 30)).toMatchObject({ items: items, shown: 23, hasMore: false })
})

test('xin vượt quá tổng thì kẹp; danh sách rỗng không hiện gì', () => {
  expect(listWindow(items.slice(0, 12), 30)).toMatchObject({ shown: 12, hasMore: false, items: items.slice(0, 12) })
  expect(listWindow([], 10)).toMatchObject({ items: [], shown: 0, total: 0, hasMore: false })
})

test('số kiện cần hiện để một vị trí nằm trong cửa sổ', () => {
  expect(shownToInclude(0)).toBe(10)
  expect(shownToInclude(9)).toBe(10)
  expect(shownToInclude(10)).toBe(20)
  expect(shownToInclude(-1)).toBe(10)
})
