import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { TextField } from '@/components/TextField'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { changePasswordSchema, type ChangePasswordValues } from './account-forms'
import { InfoRow } from './InfoRow'
import { FormActions, ProfileCard } from './ProfileCard'
import { fieldErrorText } from './sign-in-form'
import { useChangeMyPassword } from './useAccountMutations'

type PasswordCardProps = {
  readonly editing: boolean
  /** Không truyền khi thẻ khác đang mở form. */
  readonly onEdit: (() => void) | undefined
  readonly onClose: () => void
  /** Vừa đổi xong (bằng form này hoặc bằng mã gửi email). */
  readonly changed: boolean
  readonly onChanged: () => void
  readonly onDismissChanged: () => void
  /** Đổi bằng mã gửi email; vắng khi nguồn đăng nhập không gửi được mã. */
  readonly onChangeByCode: (() => void) | undefined
}

/** Mật khẩu luôn che. Còn nhớ mật khẩu đang dùng thì đổi ngay ở đây; quên thì đổi bằng mã gửi tới email đăng nhập. */
export function PasswordCard({ editing, onEdit, onClose, changed, onChanged, onDismissChanged, onChangeByCode }: PasswordCardProps) {
  const t = useT()
  return (
    <ProfileCard title={t('account.passwordSection')}>
      {changed ? (
        <Banner tone="success" onDismiss={onDismissChanged}>
          {t('account.passwordChanged')}
        </Banner>
      ) : null}
      {editing ? (
        <PasswordForm onCancel={onClose} onSaved={onChanged} />
      ) : (
        <>
          <InfoRow label={t('account.currentPassword')} value="••••••••" />
          {onEdit === undefined ? null : (
            <Button variant="secondary" onPress={onEdit}>
              {t('account.editPassword')}
            </Button>
          )}
        </>
      )}
      {onChangeByCode === undefined ? null : (
        <Button variant="secondary" onPress={onChangeByCode}>
          {t('account.changeByCode')}
        </Button>
      )}
    </ProfileCard>
  )
}

const EMPTY: ChangePasswordValues = { currentPassword: '', newPassword: '', confirmPassword: '' }

/** Ba ô đều che chữ. Lỗi của máy chủ nói đúng lý do (sai mật khẩu đang dùng, mất mạng), không đổ chung một câu. */
function PasswordForm({ onCancel, onSaved }: { readonly onCancel: () => void; readonly onSaved: () => void }) {
  const t = useT()
  const change = useChangeMyPassword()
  const { control, handleSubmit } = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema), defaultValues: EMPTY })
  const save = handleSubmit(({ currentPassword, newPassword }) => change.mutate({ currentPassword, newPassword }, { onSuccess: onSaved }))
  return (
    <>
      {change.error === null ? null : <Banner tone="danger">{dataErrorMessage(change.error, t)}</Banner>}
      {(['currentPassword', 'newPassword', 'confirmPassword'] as const).map((name) => (
        <Controller
          key={name}
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <TextField
              label={t(`account.${name}`)}
              secure
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldErrorText(t, fieldState.error?.message)}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={name === 'currentPassword' ? 'current-password' : 'new-password'}
              textContentType={name === 'currentPassword' ? 'password' : 'newPassword'}
            />
          )}
        />
      ))}
      <FormActions saveLabel={t('account.changePasswordDirect')} pending={change.isPending} onCancel={onCancel} onSave={() => void save()} />
    </>
  )
}
