import type { ComponentProps } from 'react'
import { useController } from 'react-hook-form'

import { TextField } from '@/components/TextField'
import { useT, type TFunction } from '@/lib/i18n'

import { isPackageFormError, type PackageFormInput } from '../package-form'

/** Ô chữ của form; loại hàng là ô chọn. */
type TextName = Exclude<{ [K in keyof PackageFormInput]: PackageFormInput[K] extends string ? K : never }[keyof PackageFormInput], 'handlingClass'>

type FormTextFieldProps = Omit<ComponentProps<typeof TextField>, 'value' | 'onChangeText' | 'onBlur' | 'error'> & { name: TextName }

/** Ô chữ nối vào form kiện; câu lỗi dịch từ mã. */
export function FormTextField({ name, ...rest }: FormTextFieldProps) {
  const t = useT()
  const { field, fieldState } = useController<PackageFormInput, TextName>({ name })
  return (
    <TextField
      {...rest}
      value={field.value}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      error={packageErrorText(t, fieldState.error?.message)}
    />
  )
}

export const packageErrorText = (t: TFunction, code: string | undefined) =>
  code !== undefined && isPackageFormError(code) ? t(`companyPackages.form.errors.${code}`) : undefined
