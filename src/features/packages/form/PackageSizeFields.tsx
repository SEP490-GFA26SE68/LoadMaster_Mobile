import { useController, useFormContext } from 'react-hook-form'

import { AppText } from '@/components/AppText'
import { PickerField } from '@/components/PickerField'
import { decimalText } from '@/lib/decimal-input'
import { dataErrorMessage, useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import type { PackageFormInput } from '../package-form'
import { usePackageTypeOptions } from '../usePackagesQueries'

import { FormSection } from './FormSection'
import { FormTextField } from './FormTextField'

/** Giá trị của mục "Không chọn loại" trong danh sách. */
const NO_TYPE = ''

/** Loại kiện, kích thước, khối lượng. Có loại thì kích thước theo loại, không nhập; khối lượng điền theo loại tới khi người dùng tự gõ. */
export function PackageSizeFields() {
  const { colors } = useTheme()
  const t = useT()
  const format = useFormat()
  const query = usePackageTypeOptions()
  const { field } = useController<PackageFormInput, 'typeId'>({ name: 'typeId' })
  const { getValues, setValue, formState } = useFormContext<PackageFormInput>()
  const find = (id: string | null) => query.data?.find((item) => item.id === id)
  const type = find(field.value)

  const handleChange = (value: string) => {
    const id = value === NO_TYPE ? null : value
    const typed = getValues('weight').trim()
    const next = find(id)
    if (next !== undefined && (typed === '' || (type !== undefined && typed === decimalText(type.weightKg)))) {
      setValue('weight', decimalText(next.weightKg), { shouldValidate: formState.isSubmitted })
    }
    field.onChange(id)
  }

  const noType = { value: NO_TYPE, label: t('companyPackages.form.noType'), description: t('companyPackages.form.noTypeHint') }
  return (
    <FormSection title={t('companyPackages.form.sections.size')}>
      <PickerField
        label={t('companyPackages.form.type')}
        placeholder={field.value === null ? noType.label : query.isPending ? t('companyPackages.form.typesLoading') : field.value}
        options={
          query.data && [
            noType,
            ...query.data.map((item) => ({
              value: item.id,
              label: item.name,
              description: format.dimensions(item.lengthCm, item.widthCm, item.heightCm),
            })),
          ]
        }
        value={field.value ?? NO_TYPE}
        onChange={handleChange}
        loadingLabel={t('companyPackages.form.typesLoading')}
        loadError={query.isError ? dataErrorMessage(query.error, t) : undefined}
        onRetry={() => void query.refetch()}
      />
      {field.value === null ? (
        <>
          <FormTextField name="length" label={t('companyPackages.form.length')} keyboardType="decimal-pad" />
          <FormTextField name="width" label={t('companyPackages.form.width')} keyboardType="decimal-pad" />
          <FormTextField name="height" label={t('companyPackages.form.height')} keyboardType="decimal-pad" />
        </>
      ) : type === undefined ? null : (
        <AppText color={colors.text2} accessibilityLiveRegion="polite">
          {t('companyPackages.form.typeSize', { size: format.dimensions(type.lengthCm, type.widthCm, type.heightCm) })}
        </AppText>
      )}
      <FormTextField name="weight" label={t('companyPackages.form.weight')} keyboardType="decimal-pad" />
    </FormSection>
  )
}
