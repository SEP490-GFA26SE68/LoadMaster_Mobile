import type { ApiClient } from '@/data/http'

import { LIST_PAGE_SIZE, mergePages, readListPage, slicePage } from './paged'

type Row = { readonly id: number }

const rowsOf = (from: number, count: number): Row[] => Array.from({ length: count }, (_, index) => ({ id: from + index }))

function clientOf(pages: readonly (readonly Row[])[]) {
  const get = jest.fn(async (_path: string, options?: { query?: Record<string, unknown> }) => pages[Number(options?.query?.page)] ?? [])
  return { client: { get } as unknown as ApiClient, get }
}

const toItem = (dto: Row) => ({ id: String(dto.id) })

describe('readListPage', () => {
  test('trang đủ dòng thì còn trang kế; tham số tìm, lọc đi kèm trang', async () => {
    const { client, get } = clientOf([rowsOf(1, LIST_PAGE_SIZE), rowsOf(100, 3)])
    const first = await readListPage(client, '/api/things', { search: 'binh' }, 0, toItem)
    expect(first.items).toHaveLength(LIST_PAGE_SIZE)
    expect(first.nextPage).toBe(1)
    expect(get).toHaveBeenLastCalledWith('/api/things', { query: { search: 'binh', page: 0, size: LIST_PAGE_SIZE } })
    const second = await readListPage(client, '/api/things', {}, 1, toItem)
    expect(second.items.map(({ id }) => id)).toEqual(['100', '101', '102'])
    expect(second.nextPage).toBeNull()
  })

  test('cả trang bị bỏ mà còn trang kế thì đọc tiếp; máy chủ trả rỗng là hết', async () => {
    const { client, get } = clientOf([rowsOf(1, LIST_PAGE_SIZE), rowsOf(100, 2)])
    const page = await readListPage(client, '/api/things', {}, 0, (dto: Row) => (dto.id < 100 ? null : toItem(dto)))
    expect(page).toEqual({ items: [{ id: '100' }, { id: '101' }], nextPage: null })
    expect(get).toHaveBeenCalledTimes(2)
    expect(await readListPage(clientOf([]).client, '/api/things', {}, 0, toItem)).toEqual({ items: [], nextPage: null })
  })
})

test('slicePage cắt đúng trang và biết trang cuối', () => {
  const rows = rowsOf(1, LIST_PAGE_SIZE + 1)
  expect(slicePage(rows, 0)).toEqual({ items: rows.slice(0, LIST_PAGE_SIZE), nextPage: 1 })
  expect(slicePage(rows, 1)).toEqual({ items: [{ id: LIST_PAGE_SIZE + 1 }], nextPage: null })
  expect(slicePage(rows.slice(0, LIST_PAGE_SIZE), 0).nextPage).toBeNull()
})

test('mergePages giữ một dòng cho mỗi mã', () => {
  expect(
    mergePages([
      { items: [{ id: 'a' }, { id: 'b' }], nextPage: 1 },
      { items: [{ id: 'b' }, { id: 'c' }], nextPage: null },
    ]),
  ).toEqual([{ id: 'a' }, { id: 'b' }, { id: 'c' }])
})
