import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useCallback, useState } from 'react'

import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { useT } from '@/lib/i18n'

import { useAuth } from './AuthProvider'
import { CompanyCard } from './CompanyCard'
import { ForgotPasswordFlow } from './ForgotPasswordFlow'
import { PasswordCard } from './PasswordCard'
import type { PasswordResetApi } from './password-reset-api'
import { PersonalInfoCard } from './PersonalInfoCard'
import { usePasswordReset } from './usePasswordReset'

/**
 * Trang Thông tin cá nhân (mở từ Tài khoản): họ tên và liên hệ (sửa được họ tên, số điện thoại), công ty (chỉ xem), mật khẩu. Mỗi lúc một
 * form. Đổi mật khẩu bằng mã gửi email thay cả trang bằng ba bước Đặt lại mật khẩu, xong hay thoát thì về lại đây, vẫn đăng nhập.
 */
export function ProfileScreen({ passwordReset }: { readonly passwordReset?: PasswordResetApi } = {}) {
  const t = useT()
  const router = useRouter()
  const { user } = useAuth()
  const reset = usePasswordReset(passwordReset)
  const [editing, setEditing] = useState<'contact' | 'password' | 'byCode' | null>(null)
  const [passwordChanged, setPasswordChanged] = useState(false)
  const close = useCallback(() => setEditing(null), [])

  if (user === null) return null

  const finishPassword = () => {
    setPasswordChanged(true)
    setEditing(null)
  }
  const startPassword = (way: 'password' | 'byCode') => () => {
    setPasswordChanged(false)
    setEditing(way)
  }

  if (editing === 'byCode' && reset !== null) {
    return (
      <Screen title={t('account.changePassword')} scroll>
        <ForgotPasswordFlow api={reset} initialEmail={user.email} onDone={finishPassword} onCancel={close} cancelLabel={t('account.backToProfile')} />
      </Screen>
    )
  }

  return (
    <Screen
      title={t('account.personalInfo')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={() => router.back()} />}
      scroll>
      <PersonalInfoCard
        user={user}
        editing={editing === 'contact'}
        onEdit={editing === null ? () => setEditing('contact') : undefined}
        onClose={close}
      />
      <CompanyCard user={user} />
      <PasswordCard
        editing={editing === 'password'}
        onEdit={editing === null ? startPassword('password') : undefined}
        onClose={close}
        changed={passwordChanged}
        onChanged={finishPassword}
        onDismissChanged={() => setPasswordChanged(false)}
        onChangeByCode={reset === null || editing === 'contact' ? undefined : startPassword('byCode')}
      />
    </Screen>
  )
}
