import type { ComponentProps } from 'react'
import { useController } from 'react-hook-form'

import { SwitchRow } from '@/components/SwitchRow'
import { TextField } from '@/components/TextField'
import { useT } from '@/lib/i18n'

import { isPackageTypeFormError, type PackageTypeFormInput } from './package-type-form'

type NameOf<V> = { [K in keyof PackageTypeFormInput]: PackageTypeFormInput[K] extends V ? K : never }[keyof PackageTypeFormInput]
type TextName = NameOf<string>
type SwitchName = NameOf<boolean>

type TypeTextFieldProps = Omit<ComponentProps<typeof TextField>, 'value' | 'onChangeText' | 'onBlur' | 'error'> & { name: TextName }

/** Ô chữ nối vào form loại kiện; câu lỗi dịch từ mã. */
export function TypeTextField({ name, ...rest }: TypeTextFieldProps) {
  const t = useT()
  const { field, fieldState } = useController<PackageTypeFormInput, TextName>({ name })
  const code = fieldState.error?.message
  return (
    <TextField
      {...rest}
      value={field.value}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      error={isPackageTypeFormError(code) ? t(`companyPackages.types.errors.${code}`) : undefined}
    />
  )
}

/** Công tắc nối vào form loại kiện. */
export function TypeSwitch({ name, label }: { name: SwitchName; label: string }) {
  const { field } = useController<PackageTypeFormInput, SwitchName>({ name })
  return <SwitchRow label={label} value={field.value} onChange={field.onChange} />
}
