import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, Modal, Platform, StyleSheet, View } from 'react-native'
import { FullWindowOverlay } from 'react-native-screens'

import { useAuth } from '@/features/auth/AuthProvider'
import { createStyles } from '@/theme/theme'

import { RELOCK_AFTER_MS } from './app-lock'
import { useAppLock } from './app-lock-store'
import { AppLockScreen } from './AppLockScreen'
import { supportsDeviceLock } from './device-lock'

/** Đang đọc lựa chọn của người này (che, chưa hỏi) · đang khoá · đang mở. */
type Phase = 'checking' | 'locked' | 'open'

/**
 * Khoá ứng dụng phủ lên cả nhóm đã đăng nhập: hỏi khi mở app bằng phiên đã cất, và khi quay lại sau `RELOCK_MINUTES` phút ở nền. Vừa đăng
 * nhập bằng mật khẩu thì không hỏi. Màn bên dưới **giữ nguyên, chỉ bị che**: gỡ ra là phiên GPS của tài xế dừng, form đang nhập mất chữ.
 */
export function AppLockGate({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const { user, restored } = useAuth()
  const enabled = useAppLock(user?.id)
  const [phase, setPhase] = useState<Phase>(restored && supportsDeviceLock() ? 'checking' : 'open')
  if (phase === 'checking' && enabled !== null) setPhase(enabled ? 'locked' : 'open')
  useRelock(enabled === true && supportsDeviceLock(), setPhase)

  const covered = phase !== 'open'
  return (
    <View style={styles.fill}>
      <View style={styles.fill} accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}>
        {children}
      </View>
      {phase === 'checking' ? <View style={styles.cover} /> : null}
      {phase === 'locked' ? (
        <Overlay>
          <AppLockScreen onUnlock={() => setPhase('open')} />
        </Overlay>
      ) : null}
    </View>
  )
}

/**
 * App xuống nền (`background`; `inactive` là hộp hỏi của máy hay thanh thông báo) rồi quay lại sau đủ lâu thì khoá. Mốc rời app nằm ở ref:
 * cổng vẽ lại lúc app ở nền (hồ sơ đổi) không làm mất mốc.
 */
function useRelock(enabled: boolean, setPhase: (phase: Phase) => void) {
  const leftAt = useRef<number | null>(null)
  useEffect(() => {
    if (!enabled) return
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'background') leftAt.current = Date.now()
      if (status !== 'active' || leftAt.current === null) return
      const away = Date.now() - leftAt.current
      leftAt.current = null
      if (away >= RELOCK_AFTER_MS) setPhase('locked')
    })
    return () => subscription.remove()
  }, [enabled, setPhase])
}

/** Phủ cả tờ trượt và hộp thoại đang mở: iOS là cửa sổ riêng trên cùng, Android là hộp thoại mở sau cùng (nút quay lại không đóng nó). */
function Overlay({ children }: { children: ReactNode }) {
  const styles = useStyles()
  if (Platform.OS === 'ios') {
    return (
      <FullWindowOverlay>
        <View style={styles.window}>{children}</View>
      </FullWindowOverlay>
    )
  }
  return (
    <Modal visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => undefined}>
      {children}
    </Modal>
  )
}

const useStyles = createStyles(({ colors }) => ({
  fill: { flex: 1 },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.app },
  window: { flex: 1, backgroundColor: colors.app },
}))
