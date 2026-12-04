import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { CONTENT_MAX_WIDTH, space } from '@/theme/tokens'

import { AppText } from './AppText'
import { Button } from './Button'
import { Skeleton, type SkeletonShape } from './Skeleton'

/**
 * Ba trạng thái chung của một màn đọc dữ liệu: đang tải, lỗi (kèm thử lại), chưa có gì.
 *
 * Đang tải là một phần tử đọc duy nhất (vai trò `progressbar`, tên là chữ hiện ra); `label` thay câu chung "Đang tải…" khi màn nói được
 * cụ thể hơn ("Đang tải chuyến", "Đang bắt đầu soạn hàng"). Màn đang đọc cả trang thì truyền `shape`: khung xương của danh sách hay của
 * trang chi tiết thay vòng quay và chữ — chữ vẫn là tên của phần tử. Vòng quay ở lại cho việc đang làm và cho chỗ nhỏ (thẻ, tờ).
 * `fill`: khung xương nằm thẳng trong thân `Screen` không cuộn (thân đó không có lề) nên tự giữ lề của cột và cắt phần quá màn.
 */
export function LoadingState({ label, shape, fill = false }: { label?: string; shape?: SkeletonShape; fill?: boolean } = {}) {
  const { colors } = useTheme()
  const t = useT()
  const text = label ?? t('common.loading')
  if (shape !== undefined) {
    return (
      <View accessible accessibilityRole="progressbar" accessibilityLabel={text} style={fill ? styles.fill : null}>
        <Skeleton shape={shape} />
      </View>
    )
  }
  return (
    <View style={styles.center} accessible accessibilityRole="progressbar" accessibilityLabel={text}>
      <ActivityIndicator size="large" color={colors.primary} />
      <AppText color={colors.text2}>{text}</AppText>
    </View>
  )
}

/**
 * Lần đọc lỗi, kèm nút thử lại. Câu lỗi mang vai trò `alert` trong vùng `accessibilityLiveRegion` như `Banner` — vai trò `alert` một mình
 * không được trình đọc màn hình đọc lên.
 */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { colors } = useTheme()
  const t = useT()
  return (
    <View style={styles.center}>
      <AppText variant="heading" accessibilityRole="header">
        {t('common.loadFailed')}
      </AppText>
      <AppText color={colors.text2} style={styles.text} accessibilityRole="alert" accessibilityLiveRegion="polite">
        {message}
      </AppText>
      <Button variant="secondary" onPress={onRetry}>
        {t('common.retry')}
      </Button>
    </View>
  )
}

/**
 * Chưa có gì để hiện, hoặc vì sao màn không làm được việc của nó. `alert`: câu là một lỗi (hay kết quả "không tìm thấy" của lần tra) —
 * vai trò `alert` trong vùng `accessibilityLiveRegion` như `ErrorState`, nên trình đọc màn hình đọc ngay khi hiện.
 */
export function EmptyState({ title, description, alert = false }: { title: string; description: string; alert?: boolean }) {
  const { colors } = useTheme()
  return (
    <View style={styles.center}>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      <AppText
        color={colors.text2}
        style={styles.text}
        accessibilityRole={alert ? 'alert' : undefined}
        accessibilityLiveRegion={alert ? 'polite' : 'none'}>
        {description}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[3], padding: space[6] },
  fill: { flex: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', padding: space[4], overflow: 'hidden' },
  text: { textAlign: 'center' },
})
