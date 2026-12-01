import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Save } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { KeyboardAvoidingView, StyleSheet } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { FormSection } from '../form/FormSection'

import { packageTypeFormSchema, type PackageTypeFormInput } from './package-type-form'
import type { PackageTypeFields } from './package-types-model'
import { TypeSwitch, TypeTextField } from './TypeFields'
import { usePackageTypesCapabilities } from './usePackageTypesQueries'

type PackageTypeFormProps = {
  title: string
  submitLabel: string
  defaults: PackageTypeFormInput
  savedTopLoadCapacity?: number | null
  pending: boolean
  error: unknown
  onSubmit: (values: PackageTypeFields) => void
  back: () => void
  /** Việc khác của màn (xoá), đứng sau các ô. */
  children?: ReactNode
}

/** Form một loại kiện, dùng cho thêm và sửa; chỉ có ô nguồn đang dùng lưu được. */
export function PackageTypeForm({
  title,
  submitLabel,
  defaults,
  savedTopLoadCapacity = null,
  pending,
  error,
  onSubmit,
  back,
  children,
}: PackageTypeFormProps) {
  const { colors } = useTheme()
  const t = useT()
  const capabilities = usePackageTypesCapabilities()
  const form = useForm<PackageTypeFormInput, unknown, PackageTypeFields>({
    resolver: zodResolver(packageTypeFormSchema({ capabilities, savedTopLoadCapacity })),
    defaultValues: defaults,
  })
  const submit = form.handleSubmit((values) => onSubmit(values))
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
          <FormSection title={t('companyPackages.types.sections.identity')}>
            <AppText color={colors.text2}>{t('companyPackages.types.description')}</AppText>
            <TypeTextField name="name" label={t('companyPackages.types.name')} placeholder={t('companyPackages.types.namePlaceholder')} />
            {capabilities.codes ? (
              <TypeTextField
                name="code"
                label={t('companyPackages.types.code')}
                placeholder={t('companyPackages.types.codePlaceholder')}
                autoCapitalize="characters"
                autoCorrect={false}
              />
            ) : null}
          </FormSection>
          <FormSection title={t('companyPackages.form.sections.size')}>
            <TypeTextField name="length" label={t('companyPackages.form.length')} keyboardType="decimal-pad" />
            <TypeTextField name="width" label={t('companyPackages.form.width')} keyboardType="decimal-pad" />
            <TypeTextField name="height" label={t('companyPackages.form.height')} keyboardType="decimal-pad" />
            <TypeTextField name="weight" label={t('companyPackages.form.weight')} keyboardType="decimal-pad" />
          </FormSection>
          <FormSection title={t('companyPackages.form.sections.rules')}>
            <TypeTextField
              name="maxStackWeight"
              label={t('companyPackages.form.maxTopLoad')}
              hint={t('companyPackages.types.stackHint')}
              keyboardType="decimal-pad"
            />
            {capabilities.topLoadCapacity ? (
              <TypeTextField
                name="topLoadCapacity"
                label={t('companyPackages.types.topLoad')}
                hint={t('companyPackages.form.maxTopLoadHint')}
                keyboardType="decimal-pad"
              />
            ) : null}
            <TypeSwitch name="fragile" label={t('companyPackages.types.fragileSwitch')} />
            <RotationSwitches />
          </FormSection>
        </FormProvider>
        {children}
      </Screen>
    </KeyboardAvoidingView>
  )
}

/** Cho xoay hay không; cho xoay thì chọn được từng trục khi nguồn khai từng trục. */
function RotationSwitches() {
  const { colors } = useTheme()
  const t = useT()
  const { rotationAxes } = usePackageTypesCapabilities()
  const allowed = useWatch<PackageTypeFormInput, 'rotationAllowed'>({ name: 'rotationAllowed' })
  return (
    <>
      <TypeSwitch name="rotationAllowed" label={t('companyPackages.types.rotation')} />
      {!allowed ? (
        <AppText color={colors.text2} accessibilityLiveRegion="polite">
          {t('companyPackages.types.rotationOff')}
        </AppText>
      ) : rotationAxes ? (
        <>
          <TypeSwitch name="rotateX" label={t('companyPackages.types.rotateX')} />
          <TypeSwitch name="rotateY" label={t('companyPackages.types.rotateY')} />
          <TypeSwitch name="rotateZ" label={t('companyPackages.types.rotateZ')} />
        </>
      ) : null}
    </>
  )
}

const styles = StyleSheet.create({ flex: { flex: 1 } })
