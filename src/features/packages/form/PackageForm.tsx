import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Save } from 'lucide-react-native'
import { FormProvider, useForm } from 'react-hook-form'
import { KeyboardAvoidingView, StyleSheet } from 'react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { packageEditOf, packageFormSchema, type PackageFormInput } from '../package-form'
import type { NewPackages, PackageRules } from '../packages-model'
import { usePackagesCapabilities } from '../usePackagesQueries'

import { PackageCargoFields } from './PackageCargoFields'
import { PackageIdentityFields } from './PackageIdentityFields'
import { PackageSizeFields } from './PackageSizeFields'

type PackageFormProps = {
  mode: 'create' | 'edit'
  title: string
  submitLabel: string
  defaults: PackageFormInput
  /** Luật xếp đang lưu của kiện đang sửa. */
  savedRules?: PackageRules | null
  pending: boolean
  error: unknown
  onSubmit: (values: NewPackages, input: PackageFormInput) => void
  back: () => void
}

/** Form một kiện, dùng cho thêm và sửa. Lỗi nằm ở từng ô; chân màn nói còn ô sai hoặc vì sao nguồn từ chối. */
export function PackageForm({ mode, title, submitLabel, defaults, savedRules = null, pending, error, onSubmit, back }: PackageFormProps) {
  const t = useT()
  const { requiresRequirement, cargoNotes } = usePackagesCapabilities()
  const form = useForm<PackageFormInput, unknown, NewPackages>({
    resolver: zodResolver(packageFormSchema({ mode, requiresRequirement, cargoNotes })),
    defaultValues: defaults,
  })
  const { dirtyFields } = form.formState
  const submit = form.handleSubmit((values) => onSubmit(mode === 'edit' ? packageEditOf(values, savedRules, dirtyFields) : values, form.getValues()))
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
