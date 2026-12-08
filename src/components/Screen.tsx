import { useRef, type ReactNode } from 'react'
import { RefreshControl, ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { createStyles, useTheme } from '@/theme/theme'
import { CONTENT_MAX_WIDTH, space, TOUCH } from '@/theme/tokens'

import { AppText } from './AppText'
import { OfflineStrip } from './OfflineGate'
import { SkyBackdrop } from './SkyBackdrop'

export type ScreenProps = {
  title: string
  /** Điều khiển ở mép trái dải trời, trước tiêu đề: nút quay lại (56), số điểm giao. */
  leading?: ReactNode
  /** Điều khiển ở mép phải dải trời (nút nền đặc 56). */
  actions?: ReactNode
  /** Phần dưới hàng tiêu đề, vẫn trong dải trời (dải tiến độ theo điểm giao). */
  below?: ReactNode
  /**
   * Phần đầu của nội dung nằm trên dải trời (tổng lương của phiếu lương): cuộn cùng nội dung, nối liền dải trời cố định bên trên, nền
   * `skyEnd`. Chỉ có tác dụng khi `scroll`.
   */
  hero?: ReactNode
  /** Nội dung dài: màn tự cuộn và giữ lề. Màn có danh sách riêng (`SectionList`) thì không bật. */
  scroll?: boolean
  /** Kéo xuống để đọc lại — chỉ khi `scroll`. */
  refresh?: { readonly refreshing: boolean; readonly onRefresh: () => void }
  /**
   * Cuộn gần đáy thì gọi một lần (kéo lên khỏi đáy mới gọi lại) — danh sách kiện trong màn tải thêm 10 dòng. Chỉ khi `scroll`.
   */
  onEndReached?: () => void
  /** Chân màn dính đáy (nút chính của bước), chừa vùng an toàn dưới đáy máy. */
  footer?: ReactNode
  children: ReactNode
}

/**
 * Khung của một màn: dải trời nền tối mang tiêu đề (header của màn — chỉ chứa chữ tiêu đề), dưới đó là vùng làm việc nền `app`, và chân
 * màn khi có. Dải trời tự chừa tai thỏ / thanh trạng thái.
 */
export function Screen({ title, leading, actions, below, hero, scroll = false, refresh, onEndReached, footer, children }: ScreenProps) {
  const { colors } = useTheme()
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const endLock = useRef(false)
  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (onEndReached === undefined) return
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent
    if (contentOffset.y + layoutMeasurement.height < contentSize.height - 64) {
      endLock.current = false
      return
    }
    if (endLock.current) return
    endLock.current = true
    onEndReached()
  }
  return (
    <View style={styles.root}>
      <View style={[styles.sky, hero !== undefined && styles.skyOverHero, { paddingTop: insets.top + space[2] }]}>
        <SkyBackdrop />
        <View style={styles.skyRow}>
          {leading}
          <AppText variant="title" color={colors.skyText} accessibilityRole="header" style={styles.title}>
            {title}
          </AppText>
          {actions}
        </View>
        {below === undefined ? null : <View style={styles.below}>{below}</View>}
      </View>
      {/* Mất mạng ở màn đọc ghi backend: dải nằm ngoài vùng cuộn để luôn thấy */}
      <OfflineStrip />
      {scroll ? (
        // Lần chạm đi theo cây React, xuyên qua `Modal`: thiếu "handled" thì khi bàn phím đang mở, mọi nút của màn và của tờ trượt
        // (`Sheet`) đặt trong màn đều phải bấm hai lần — lần đầu chỉ đóng bàn phím
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scroll, hero !== undefined && styles.scrollUnderHero]}
          onScroll={onEndReached === undefined ? undefined : handleScroll}
          scrollEventThrottle={onEndReached === undefined ? undefined : 16}
          refreshControl={
            refresh === undefined ? undefined : (
              <RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} tintColor={hero === undefined ? colors.primary : colors.skyText} />
            )
          }>
          {hero === undefined ? null : (
            <View style={styles.hero}>
              {/* Kéo quá đầu danh sách (iOS) để lộ phía trên phần tổng: phần đó cũng là dải trời, không phải nền sáng của màn */}
              <View style={styles.heroOverscroll} />
              <View style={styles.heroColumn}>{hero}</View>
            </View>
          )}
          <View style={styles.column}>{children}</View>
        </ScrollView>
      ) : (
        <View style={styles.body}>{children}</View>
      )}
      {footer === undefined ? null : (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space[3] }]}>
          <View style={styles.footerColumn}>{footer}</View>
        </View>
      )}
    </View>
  )
}

/** Cột nội dung rộng tối đa CONTENT_MAX_WIDTH, lề 16 nằm trong cột: tiêu đề, thẻ và chân màn thẳng một mép trên máy tính bảng. */
const COLUMN = { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: space[4] } as const

const useStyles = createStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.app },
  // Màu nền là dự phòng khi SVG của `SkyBackdrop` chưa vẽ; đáy dải là `skyEnd` để nối liền phần tổng (`hero`) bên dưới
  sky: { backgroundColor: colors.skyEnd, paddingBottom: space[3], overflow: 'hidden' },
  // Dải trời cao lẻ điểm ảnh (153,3) thì mép nối với phần tổng bên dưới hoà với nền sáng thành một vạch mảnh: dải đè xuống 1 điểm để che
  skyOverHero: { marginBottom: -1, zIndex: 1 },
  skyRow: { ...COLUMN, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] },
  title: { flex: 1 },
  below: { ...COLUMN, paddingTop: space[3] },
  body: { flex: 1 },
  scroll: { paddingTop: space[4], paddingBottom: space[8] },
  scrollUnderHero: { paddingTop: 0 },
  hero: { backgroundColor: colors.skyEnd, marginBottom: space[4] },
  heroOverscroll: { position: 'absolute', left: 0, right: 0, top: -1000, height: 1000, backgroundColor: colors.skyEnd },
  heroColumn: { ...COLUMN, paddingTop: space[2], paddingBottom: space[5], gap: space[4] },
  column: { ...COLUMN, gap: space[4] },
  footer: { paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors.bg },
  footerColumn: { ...COLUMN, gap: space[2] },
}))
