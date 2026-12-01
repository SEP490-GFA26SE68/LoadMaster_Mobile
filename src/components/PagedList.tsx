import { useState, type ReactElement, type ReactNode } from 'react'
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native'

import { dataErrorMessage, useT } from '@/lib/i18n'
import type { InfiniteList } from '@/lib/useInfiniteList'
import { useTheme } from '@/theme/theme'
import { CONTENT_MAX_WIDTH, space } from '@/theme/tokens'

import { Banner } from './Banner'
import { Button } from './Button'
import { EmptyState, ErrorState, LoadingState } from './StateView'

type PagedListProps<T> = {
  list: InfiniteList<T>
  renderItem: (item: T) => ReactElement
  /** Ô tìm và các hàng lọc: luôn vẽ, kể cả khi đang tải, lỗi hay rỗng, để ô tìm không mất con trỏ giữa hai lần gõ. */
  filters?: ReactNode
  /** Đang có từ khoá hay bộ lọc: danh sách rỗng là "không khớp" kèm nút Xoá lọc, không phải "chưa có gì". */
  filtered: boolean
  onClearFilters: () => void
  loadingLabel: string
  empty: { readonly title: string; readonly description: string }
}

/** Đọc trang kế khi còn chừng nửa màn nữa là hết danh sách. */
const END_THRESHOLD = 0.5

/**
 * Danh sách cuộn tải thêm của các màn chỉ xem: đang tải, lỗi, chưa có gì, không khớp bộ lọc nằm trong thân danh sách dưới các bộ lọc; kéo
 * xuống để đọc lại (vòng quay chỉ cho lần kéo của người dùng); cuộn tới cuối thì đọc trang kế. Đã có danh sách mà lần đọc lại lỗi thì giữ
 * danh sách, nói lỗi ở đầu; trang kế lỗi thì nói ở chân kèm nút thử lại.
 */
export function PagedList<T extends { readonly id: string }>({
  list,
  renderItem,
  filters,
  filtered,
  onClearFilters,
  loadingLabel,
  empty,
}: PagedListProps<T>) {
  const { colors } = useTheme()
  const t = useT()
  const [refreshing, setRefreshing] = useState(false)
  const { items, error, moreError, loadingMore } = list

  function handleRefresh() {
    setRefreshing(true)
    void list.refetch().finally(() => setRefreshing(false))
  }

  // Trang kế vừa lỗi: chờ người dùng bấm thử lại, không tự đọc lại mỗi lần cuộn
  function handleEndReached() {
    if (moreError === null) list.loadMore()
  }

  return (
    <FlatList
      data={items ?? []}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => renderItem(item)}
      ListHeaderComponent={
        <View style={styles.header}>
          {items !== undefined && error !== null ? <Banner tone="danger">{dataErrorMessage(error, t)}</Banner> : null}
          {filters}
        </View>
      }
      ListHeaderComponentStyle={styles.headerGap}
      ListFooterComponent={
        loadingMore || moreError !== null ? (
          <View style={styles.footer}>
            {moreError === null ? (
              <View accessible accessibilityRole="progressbar" accessibilityLabel={t('common.list.loadingMore')}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : (
              <>
                <Banner tone="danger">{dataErrorMessage(moreError, t)}</Banner>
                <Button variant="secondary" loading={loadingMore} onPress={list.loadMore}>
                  {t('common.retry')}
                </Button>
              </>
            )}
          </View>
        ) : null
      }
      ListEmptyComponent={
        items === undefined ? (
          error === null ? (
            <LoadingState label={loadingLabel} shape="list" />
          ) : (
            <ErrorState message={dataErrorMessage(error, t)} onRetry={() => void list.refetch()} />
          )
        ) : filtered ? (
          <View style={styles.empty}>
            <EmptyState title={t('common.list.noMatchTitle')} description={t('common.list.noMatchDescription')} />
            <Button variant="secondary" onPress={onClearFilters}>
              {t('common.list.clearFilters')}
            </Button>
          </View>
        ) : (
          <EmptyState title={empty.title} description={empty.description} />
        )
      }
      ItemSeparatorComponent={Separator}
      onEndReached={handleEndReached}
      onEndReachedThreshold={END_THRESHOLD}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
    />
  )
}

function Separator() {
  return <View style={styles.separator} />
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', padding: space[4], paddingBottom: space[8] },
  header: { gap: space[3] },
  headerGap: { paddingBottom: space[3] },
  footer: { gap: space[3], paddingTop: space[4] },
  empty: { flex: 1, gap: space[4], paddingBottom: space[4] },
  separator: { height: space[3] },
})
