import { LockOpen, LogOut } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { Keyboard } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Screen } from '@/components/Screen'
import { useAuth } from '@/features/auth/AuthProvider'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { askDevice } from './device-lock'

/**
 * Màn khoá: ai đang đăng nhập, nút hỏi máy (hiện ra là hỏi luôn một lần) và lối ra là đăng xuất. Không có mật khẩu ở đây — quên cách mở
 * khoá máy thì đăng xuất rồi đăng nhập lại.
 */
export function AppLockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { colors } = useTheme()
  const t = useT()
  const { user, signOut } = useAuth()
  const [asking, setAsking] = useState(false)
  const [problem, setProblem] = useState<'failed' | 'unavailable' | null>(null)
  const askedOnce = useRef(false)

  async function unlock() {
    setAsking(true)
    setProblem(null)
    const answer = await askDevice({ message: t('appLock.prompt.unlock'), cancel: t('appLock.prompt.cancel') })
    if (answer === 'ok') return onUnlock()
    setAsking(false)
    if (answer !== 'cancelled') setProblem(answer)
  }

  useEffect(() => {
    if (askedOnce.current) return
    askedOnce.current = true
    Keyboard.dismiss()
    void unlock()
  })

  return (
    <Screen
      title={t('appLock.lock.title')}
      scroll
      footer={
        <>
          <Button icon={LockOpen} loading={asking} onPress={() => void unlock()}>
            {t('appLock.lock.unlock')}
          </Button>
          <Button variant="secondary" icon={LogOut} onPress={() => void signOut()}>
            {t('accountLock.signOut')}
          </Button>
        </>
      }>
      <Card>
        <AppText variant="meta" color={colors.text3}>
          {t('appLock.lock.signedInAs')}
        </AppText>
        {user === null ? null : (
          <>
            <AppText variant="heading">{user.fullName}</AppText>
            <AppText color={colors.text2}>{user.email}</AppText>
          </>
        )}
      </Card>
      {problem === null ? null : <Banner tone="warning">{t(`appLock.lock.${problem}`)}</Banner>}
    </Screen>
  )
}
