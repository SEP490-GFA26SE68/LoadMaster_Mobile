import { AppText } from '@/components/AppText'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

/** Màn đang vẽ lần đọc gần nhất vì mất mạng; `at` (mốc ms) vắng là dữ liệu vừa đọc từ máy chủ — không vẽ gì. */
export function SavedAt({ at }: { at: number | undefined }) {
  const t = useT()
  const format = useFormat()
  const { colors } = useTheme()
  if (at === undefined) return null
  return <AppText color={colors.text2}>{t('driverOffline.savedAt', { time: format.time(new Date(at)) })}</AppText>
}
