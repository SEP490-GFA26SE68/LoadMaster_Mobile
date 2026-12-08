import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Save } from 'lucide-react-native'
import { FormProvider, useForm } from 'react-hook-form'
import { KeyboardAvoidingView, StyleSheet } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { packageClearFields, packageFormSchema, type PackageFormInput } from '../package-form'
import type { NewPackages } from '../packages-model'
import { usePackagesCapabilities } from '../usePackagesQueries'

import { PackageCargoFields } from './PackageCargoFields'
import { PackageIdentityFields } from './PackageIdentityFields'
import { PackageSizeFields } from './PackageSizeFields'

type PackageFormProps = {
  mode: 'create' | 'edit'
  title: string
  submitLabel: string
  defaults: PackageFormInput
  savedTopLoadKg?: number | null
  pending: boolean
  error: unknown
  onSubmit: (values: NewPackages, input: PackageFormInput) => void
  back: () => void
}

/** Form một kiện, dùng cho thêm và sửa. Lỗi nằm ở từng ô; chân màn nói còn ô sai hoặc vì sao nguồn từ chối. */
export function PackageForm({ mode, title, submitLabel, defaults, savedTopLoadKg = null, pending, error, onSubmit, back }: PackageFormProps) {
  const t = useT()
  const { requiresRequirement, cargoNotes } = usePackagesCapabilities()
  const form = useForm<PackageFormInput, unknown, NewPackages>({
    resolver: zodResolver(packageFormSchema({ mode, requiresRequirement, cargoNotes, savedTopLoadKg })),
    defaultValues: defaults,
  })
  const { dirtyFields } = form.formState
  const submit = form.handleSubmit((values) => {
    const input = form.getValues()
    onSubmit(mode === 'edit' && cargoNotes
      ? { ...values, clearFields: packageClearFields(input, defaults, dirtyFields) } : values, input)
  })
  const invalid = Object.keys(form.formState.errors).length > 0
  const message = invalid ? t('companyPackages.form.invalid') : error === null ? null : dataErrorMessage(error, t)

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen
        title={title}
        leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
        scroll
        footer={
          <>
            {message === null ? null : <Banner tone="danger">{message}</Banner>}
            <Button write icon={Save} loading={pending} onPress={() => void submit()}>
              {submitLabel}
            </Button>
          </>
        }>
        <FormProvider {...form}>
          <PackageIdentityFields creating={mode === 'create'} />
          <PackageSizeFields />
          <PackageCargoFields />
        </FormProvider>
      </Screen>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({ flex: { flex: 1 } })
