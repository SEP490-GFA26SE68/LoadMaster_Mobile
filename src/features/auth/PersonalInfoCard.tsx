import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { TextField } from '@/components/TextField'
import { dataErrorMessage, useT } from '@/lib/i18n'
import type { User } from '@/types/user'

import { profileSchema, type ProfileValues } from './account-forms'
import { InfoRow } from './InfoRow'
import { FormActions, ProfileCard } from './ProfileCard'
import { fieldErrorText } from './sign-in-form'
import { useUpdateMyProfile } from './useAccountMutations'

type PersonalInfoCardProps = {
  readonly user: User
  readonly editing: boolean
  /** Không truyền khi thẻ khác đang mở form: mỗi lúc một form, một nút chính. */
  readonly onEdit: (() => void) | undefined
  readonly onClose: () => void
}

/** Họ tên, số điện thoại (sửa được) và email đăng nhập (chỉ xem). */
export function PersonalInfoCard({ user, editing, onEdit, onClose }: PersonalInfoCardProps) {
  const t = useT()
  const [saved, setSaved] = useState(false)
  const startEdit = () => {
    setSaved(false)
    onEdit?.()
  }
  return (
    <ProfileCard
      title={t('account.contactSection')}
      action={
        editing || onEdit === undefined ? null : (
          <Button variant="secondary" onPress={startEdit}>
            {t('account.edit')}
          </Button>
        )
      }>
      {saved ? (
        <Banner tone="success" onDismiss={() => setSaved(false)}>
          {t('account.profileUpdated')}
        </Banner>
      ) : null}
      {editing ? (
        <ProfileForm
          user={user}
          onCancel={onClose}
          onSaved={() => {
            setSaved(true)
            onClose()
          }}
        />
      ) : (
        <>
          <InfoRow label={t('account.fullName')} value={user.fullName} />
          <InfoRow label={t('account.phone')} value={user.phone} />
        </>
      )}
      <InfoRow label={t('account.email')} value={user.email} readOnly />
    </ProfileCard>
  )
}

/** Form dựng lại mỗi lần mở, nên "Hủy" rồi sửa lại là chữ đang lưu. Lưu hỏng thì nói đúng lý do và giữ chữ đang nhập. */
function ProfileForm({ user, onCancel, onSaved }: { readonly user: User; readonly onCancel: () => void; readonly onSaved: () => void }) {
  const t = useT()
  const update = useUpdateMyProfile()
  const { control, handleSubmit } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: user.fullName, phone: user.phone },
  })
  const save = handleSubmit((values) => update.mutate(values, { onSuccess: onSaved }))
  return (
    <>
      {update.error === null ? null : <Banner tone="danger">{dataErrorMessage(update.error, t)}</Banner>}
      <Controller
        control={control}
        name="fullName"
        render={({ field, fieldState }) => (
          <TextField
            label={t('account.fullName')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldErrorText(t, fieldState.error?.message)}
            autoComplete="name"
            textContentType="name"
          />
        )}
      />
      <Controller
        control={control}
        name="phone"
        render={({ field, fieldState }) => (
          <TextField
            label={t('account.phone')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldErrorText(t, fieldState.error?.message)}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
          />
        )}
      />
      <FormActions saveLabel={t('account.save')} pending={update.isPending} onCancel={onCancel} onSave={() => void save()} />
    </>
  )
}
