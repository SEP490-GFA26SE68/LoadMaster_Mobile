import type { ApiClient } from '@/data/http'

/*
 * Danh sách dài đọc từng trang khi cuộn (yêu cầu giao, xe, kiện của quản lý công ty): máy chủ tìm, lọc, sắp xếp rồi cắt trang; kho mẫu làm
 * cùng việc trên mảng đã lọc. Client bỏ tổng số của `PageResponse` nên màn không hiện tổng số — chỉ biết còn trang kế hay không.
 */

/** Số dòng mỗi trang: đủ vài màn điện thoại, không kéo cả kho kiện về máy. */
export const LIST_PAGE_SIZE = 20

/** Một trang của danh sách; `nextPage` là số trang kế (trang đầu là 0), `null` là đã hết. */
export type ListPage<T> = {
  readonly items: readonly T[]
  readonly nextPage: number | null
}

export type ListQuery = Readonly<Record<string, string | number | boolean | undefined>>

/** Trần số trang đọc liền khi cả trang bị bỏ: một máy chủ trả sai không làm vòng lặp chạy mãi. */
const MAX_EMPTY_PAGES = 10

/**
 * Đọc một trang của máy chủ (`page` từ 0, `size`). Còn trang kế khi trang này đủ `size` dòng — đếm theo dòng máy chủ trả, vì `toItem` có thể
 * bỏ dòng app không hiện (`null`). Cả trang bị bỏ mà còn trang kế thì đọc tiếp, để danh sách không đứng ở một trang trống.
 */
export async function readListPage<Dto, T>(
  client: ApiClient,
  path: string,
  query: ListQuery,
  page: number,
  toItem: (dto: Dto) => T | null,
): Promise<ListPage<T>> {
  let current = page
  for (;;) {
    const rows = (await client.get<readonly Dto[] | null>(path, { query: { ...query, page: current, size: LIST_PAGE_SIZE } })) ?? []
    const items = rows.flatMap((row) => toItem(row) ?? [])
    const nextPage = rows.length < LIST_PAGE_SIZE ? null : current + 1
    if (items.length > 0 || nextPage === null || current - page >= MAX_EMPTY_PAGES) return { items, nextPage }
    current = nextPage
  }
}

/** Cắt một trang từ danh sách đã lọc, đã sắp của kho mẫu. */
export function slicePage<T>(rows: readonly T[], page: number): ListPage<T> {
  const start = page * LIST_PAGE_SIZE
  const end = start + LIST_PAGE_SIZE
  return { items: rows.slice(start, end), nextPage: end < rows.length ? page + 1 : null }
}

/** Gộp các trang đã đọc: dòng mới chen vào giữa hai lần đọc làm một dòng lặp ở trang kế, nên chỉ giữ lần đầu của mỗi mã. */
export function mergePages<T extends { readonly id: string }>(pages: readonly ListPage<T>[]): readonly T[] {
  const rows = new Map<string, T>()
  for (const page of pages) for (const item of page.items) if (!rows.has(item.id)) rows.set(item.id, item)
  return [...rows.values()]
}
