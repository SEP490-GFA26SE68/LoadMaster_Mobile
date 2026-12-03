import { useAuth } from '@/features/auth/AuthProvider'
import { useAppFontsSettled } from '@/theme/fonts'
import { useThemePreference } from '@/theme/preference'

/**
 * Đủ để vẽ màn đầu: đã biết ai đang dùng app và bảng màu nào — thiếu bảng màu thì màn nháy từ sáng sang tối — và bộ font đã nạp xong (nạp
 * lỗi hay quá thời gian chờ thì màn đầu dùng font hệ thống, không giữ splash).
 */
export function useAppReady(): boolean {
  const { status } = useAuth()
  const theme = useThemePreference()
  const fonts = useAppFontsSettled()
  return status !== 'restoring' && theme !== null && fonts
}
