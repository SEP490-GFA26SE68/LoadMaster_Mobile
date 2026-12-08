import { useRef, useState } from 'react'
import { Pressable, StyleSheet, type NativeScrollEvent, type NativeSyntheticEvent, View } from 'react-native'

import { useT } from '@/lib/i18n'
import { PAGE_SIZE, listWindow, shownToInclude, type ListWindow } from '@/lib/page-slice'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { AppText } from './AppText'

type Follow<T> = {
  /** Khoá ổn định của một dòng */
  readonly keyOf: (item: T) => string
  /** Trạng thái của dòng (đã dỡ, sự cố…): đổi thì danh sách mở thêm tới dòng đó */
  readonly stateOf: (item: T) => string
}

function statesOf<T>(list: readonly T[], { keyOf, stateOf }: Follow<T>): ReadonlyMap<string, string> {
  return new Map(list.map((item) => [keyOf(item), stateOf(item)]))
}

export type ListWindowState<T> = ListWindow<T> & {
  /** Thêm 10 kiện vào cửa sổ (màn cuộn cả trang đã tự khoá một lần mỗi lần chạm đáy). */
  readonly loadMore: () => void
  /** Thêm 10 kiện một lần; lần sau phải `release` (kéo lên khỏi đáy của `FlatList`). */
  readonly loadMoreOnce: () => void
  readonly release: () => void
}

/**
 * Cửa sổ kiện đang xem (màn kho, tài xế). Lúc mở hiện 10 kiện; `loadMore` thêm 10 (một lần mỗi lần chạm đáy, `release` khi kéo lên khỏi
 * đáy). Danh sách ngắn lại thì cửa sổ kẹp theo. Có `follow` thì một dòng vừa đổi trạng thái (quét, gõ mã, báo sự cố) kéo cửa sổ tới dòng
 * đó, để người dùng thấy ngay kết quả dù kiện còn nằm dưới phần chưa tải.
 */
export function useListWindow<T>(list: readonly T[], follow?: Follow<T>, size = PAGE_SIZE): ListWindowState<T> {
  const [shown, setShown] = useState(size)
  const lock = useRef(false)
  const [seen, setSeen] = useState<ReadonlyMap<string, string> | null>(() => (follow === undefined ? null : statesOf(list, follow)))
  if (follow !== undefined) {
    const now = statesOf(list, follow)
    const changed = seen === null ? -1 : list.findIndex((item) => seen.has(follow.keyOf(item)) && seen.get(follow.keyOf(item)) !== follow.stateOf(item))
    if (changed >= 0 || seen === null || seen.size !== now.size) {
      setSeen(now)
      if (changed >= 0) setShown((current) => Math.max(current, shownToInclude(changed, size)))
    }
  }
  const window = listWindow(list, shown)
  const loadMore = () => {
    if (!window.hasMore) return
    setShown((current) => current + size)
  }
  return {
    ...window,
    loadMore,
    loadMoreOnce: () => {
      if (lock.current || !window.hasMore) return
      lock.current = true
      setShown((current) => current + size)
    },
    release: () => {
      lock.current = false
    },
  }
}

/** `onEndReached` / `onScroll` cho `FlatList`: chạm đáy thì thêm 10 kiện; kéo lên khỏi đáy thì lần chạm đáy sau mới thêm tiếp. */
export function listScrollProps<T>(window: ListWindowState<T>) {
  return {
    onEndReached: () => {
      if (window.hasMore) window.loadMoreOnce()
    },
    onEndReachedThreshold: 0.15,
    scrollEventThrottle: 16 as const,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent
      if (contentOffset.y + layoutMeasurement.height < contentSize.height - 48) window.release()
    },
  }
}

/**
 * Câu dưới danh sách kiện: "Đã hiện 10 / 46" và gợi ý lướt xuống. Một trang thì không vẽ. Chạm câu khi còn kiện (danh sách ngắn hơn màn,
 * không cuộn được) cũng tải 10 kiện tiếp — cùng việc với lướt tới đáy.
 */
export function ListWindowStatus<T>({ window }: { window: ListWindowState<T> }) {
  const t = useT()
  const { colors } = useTheme()
  if (window.total <= PAGE_SIZE) return null
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.pager.label')}
      accessibilityHint={window.hasMore ? t('common.pager.more') : undefined}
      disabled={!window.hasMore}
      onPress={() => {
        if (window.hasMore) window.loadMore()
      }}
      style={styles.bar}>
      <View accessible accessibilityLiveRegion="polite">
        <AppText color={colors.text2} style={styles.status}>
          {t('common.pager.status', { shown: window.shown, total: window.total })}
        </AppText>
        {window.hasMore ? (
          <AppText color={colors.text3} style={styles.status}>
            {t('common.pager.more')}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  bar: { gap: space[1], paddingTop: space[3] },
  status: { textAlign: 'center' },
})
