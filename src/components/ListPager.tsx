import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { useT } from '@/lib/i18n'
import { PAGE_SIZE, pageOfIndex, pageSlice, type PageSlice } from '@/lib/page-slice'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import { AppText } from './AppText'
import { Button } from './Button'

type Follow<T> = {
  /** Khoá ổn định của một dòng */
  readonly keyOf: (item: T) => string
  /** Trạng thái của dòng (đã dỡ, sự cố…): đổi thì danh sách nhảy tới trang có dòng đó */
  readonly stateOf: (item: T) => string
}

function statesOf<T>(list: readonly T[], { keyOf, stateOf }: Follow<T>): ReadonlyMap<string, string> {
  return new Map(list.map((item) => [keyOf(item), stateOf(item)]))
}

/**
 * Trang đang xem của một danh sách kiện (màn kho, tài xế). Danh sách ngắn lại (kiện đã soạn / dỡ rời danh sách) thì trang tự kẹp về trang
 * cuối còn lại, không rơi vào trang trống. Có `follow` thì một dòng vừa đổi trạng thái (quét, gõ mã, báo sự cố) kéo danh sách về trang
 * của nó, để người dùng thấy ngay kết quả dù kiện nằm ở trang khác.
 */
export function usePageSlice<T>(list: readonly T[], follow?: Follow<T>, size = PAGE_SIZE): PageSlice<T> & { readonly setPage: (page: number) => void } {
  const [page, setPage] = useState(1)
  const [seen, setSeen] = useState<ReadonlyMap<string, string> | null>(() => (follow === undefined ? null : statesOf(list, follow)))
  if (follow !== undefined) {
    const now = statesOf(list, follow)
    const changed = seen === null ? -1 : list.findIndex((item) => seen.has(follow.keyOf(item)) && seen.get(follow.keyOf(item)) !== follow.stateOf(item))
    if (changed >= 0 || seen === null || seen.size !== now.size) {
      setSeen(now)
      if (changed >= 0) setPage(pageOfIndex(changed, size))
    }
  }
  return { ...pageSlice(list, page, size), setPage }
}

/**
 * Thanh chuyển trang dưới danh sách kiện: "Trang 2 / 5 · kiện 11–20 / 46" và hai nút Trang trước / Trang sau (56 px, cùng cỡ nút của màn
 * cảm ứng). Chỉ một trang thì không vẽ gì. Câu trang là vùng `polite` để trình đọc màn hình nói trang mới sau khi bấm.
 */
export function ListPager({ slice, onPage }: { slice: PageSlice<unknown>; onPage: (page: number) => void }) {
  const t = useT()
  const { colors } = useTheme()
  if (slice.pages <= 1) return null
  return (
    <View style={styles.bar} accessibilityRole="toolbar" accessibilityLabel={t('common.pager.label')}>
      <AppText color={colors.text2} style={styles.status} accessibilityLiveRegion="polite">
        {t('common.pager.status', { page: slice.page, pages: slice.pages, from: slice.from, to: slice.to, total: slice.total })}
      </AppText>
      <View style={styles.buttons}>
        <Button variant="secondary" icon={ChevronLeft} disabled={slice.page <= 1} onPress={() => onPage(slice.page - 1)} style={styles.button}>
          {t('common.pager.previous')}
        </Button>
        <Button variant="secondary" trailingIcon={ChevronRight} disabled={slice.page >= slice.pages} onPress={() => onPage(slice.page + 1)} style={styles.button}>
          {t('common.pager.next')}
        </Button>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { gap: space[2], paddingTop: space[3] },
  status: { textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: space[2] },
  button: { flex: 1 },
})
