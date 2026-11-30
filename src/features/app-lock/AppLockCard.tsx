import { useEffect, useState } from 'react'
import { AppState, Pressable, StyleSheet, Switch, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { isForeground } from '@/data/app-focus'
import { useAuth } from '@/features/auth/AuthProvider'
import { useT } from '@/lib/i18n'
import { badgeTones, colors, palette, space, TOUCH } from '@/theme/tokens'

import { RELOCK_MINUTES } from './app-lock'
import { setAppLock, useAppLock } from './app-lock-store'
import { askDevice, hasDeviceLock, supportsDeviceLock } from './device-lock'

/** Thẻ Khoá ứng dụng ở trang Cài đặt, của mọi vai trò. Bản cài chưa có phần native thì không có thẻ. */
export function AppLockCard() {
  return supportsDeviceLock() ? <AppLock /> : null
}

/**
 * Một công tắc, mặc định tắt. Bật hay tắt đều hỏi máy đúng người: bật để chắc người này mở lại được, tắt để người khác cầm máy đang mở
 * không gỡ khoá được. Máy chưa đặt khoá màn hình thì không bật được, kèm lý do; đang bật mà máy bỏ khoá màn hình thì tắt được ngay.
 */
function AppLock() {
  const t = useT()
  const { user } = useAuth()
  const enabled = useAppLock(user?.id)
  const [available, setAvailable] = useDeviceLock()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<'failed' | 'notSaved' | null>(null)

  const noDeviceLock = enabled === false && available === false
  const ready = enabled !== null && available !== null && !noDeviceLock && !busy
  const checked = enabled === true

  async function change(userId: string) {
    if (available === true) {
      const answer = await askDevice({ message: t('appLock.prompt.confirm'), cancel: t('appLock.prompt.cancel') })
      if (answer === 'unavailable') setAvailable(false)
      if (answer === 'failed') setProblem('failed')
      if (answer !== 'ok') return
    }
    if (!(await setAppLock(userId, !checked))) setProblem('notSaved')
  }

  async function handleChange() {
    if (!ready || user === null) return
    setBusy(true)
    setProblem(null)
    await change(user.id)
    setBusy(false)
  }

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('appLock.title')}
      </AppText>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={t('appLock.toggle')}
        accessibilityState={{ checked, disabled: !ready }}
        disabled={!ready}
        onPress={() => void handleChange()}
        style={styles.row}>
        <AppText style={styles.flex}>{t('appLock.toggle')}</AppText>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Switch
            value={checked}
            disabled={!ready}
            onValueChange={() => void handleChange()}
            trackColor={{ false: palette.neutral[500], true: colors.primary }}
            thumbColor={colors.bg}
            ios_backgroundColor={palette.neutral[500]}
          />
        </View>
      </Pressable>
      <AppText variant="meta" color={colors.text3}>
        {noDeviceLock ? t('appLock.noDeviceLock') : t('appLock.hint', { minutes: RELOCK_MINUTES })}
      </AppText>
      {problem === null ? null : (
        <AppText variant="label" color={badgeTones.danger.fg} accessibilityLiveRegion="polite">
          {t(`appLock.${problem}`)}
        </AppText>
      )}
    </Card>
  )
}

/** Máy có khoá màn hình không (`null`: đang đọc). Đọc lại khi quay về app: người dùng có thể vừa đặt khoá ở cài đặt của máy. */
function useDeviceLock() {
  const [available, setAvailable] = useState<boolean | null>(null)

  useEffect(() => {
    let stopped = false
    const read = () =>
      hasDeviceLock().then((next) => {
        if (!stopped) setAvailable(next)
      })
    void read()
    const subscription = AppState.addEventListener('change', (status) => {
      if (isForeground(status)) void read()
    })
    return () => {
      stopped = true
      subscription.remove()
    }
  }, [])

  return [available, setAvailable] as const
}

const styles = StyleSheet.create({
  row: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  flex: { flex: 1 },
})
