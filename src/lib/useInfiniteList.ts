import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query'
import { useMemo } from 'react'

import { mergePages, type ListPage } from './paged'

/** Danh sách cuộn tải thêm, đủ cho `PagedList` vẽ. `items` vắng khi chưa đọc được lần nào. */
export type InfiniteList<T> = {
  readonly items: readonly T[] | undefined
  readonly error: Error | null
  /** Trang kế đọc lỗi (các trang trước vẫn còn): chân danh sách có nút thử lại, không tự đọc lại. */
  readonly moreError: Error | null
  readonly loadingMore: boolean
  readonly hasMore: boolean
  readonly refetch: () => Promise<unknown>
  /** Đọc trang kế; không còn trang kế hay đang đọc thì không làm gì. */
  readonly loadMore: () => void
}

/**
 * Đọc danh sách từng trang, khoá mang đủ bộ lọc: đổi bộ lọc là một danh sách mới, đọc lại từ trang đầu. Dữ liệu đổi theo việc của điều phối
 * viên, kho và tài xế ở máy khác nên đọc lại mỗi lần mở (`staleTime: 0`).
 */
export function useInfiniteList<T extends { readonly id: string }>(
  queryKey: QueryKey,
  read: (page: number) => Promise<ListPage<T>>,
): InfiniteList<T> {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => read(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextPage,
    staleTime: 0,
  })
  const pages = query.data?.pages
  const items = useMemo(() => (pages === undefined ? undefined : mergePages(pages)), [pages])
  return {
    items,
    error: query.isFetchNextPageError ? null : query.error,
    moreError: query.isFetchNextPageError ? query.error : null,
    loadingMore: query.isFetchingNextPage,
    hasMore: query.hasNextPage,
    refetch: query.refetch,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetching) void query.fetchNextPage()
    },
  }
}
