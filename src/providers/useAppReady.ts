import { useAuth } from '@/features/auth/AuthProvider'
import { useThemePreference } from '@/theme/preference'

/** Đủ để vẽ màn đầu: đã biết ai đang dùng app và bảng màu nào — thiếu bảng màu thì màn nháy từ sáng sang tối. */
export function useAppReady(): boolean {
  const { status } = useAuth()
  const theme = useThemePreference()
  return status !== 'restoring' && theme !== null
}
