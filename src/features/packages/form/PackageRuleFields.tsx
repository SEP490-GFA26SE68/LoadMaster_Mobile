import { useController, useWatch } from 'react-hook-form'

import { AppText } from '@/components/AppText'
import { ChoiceGroup } from '@/components/ChoiceGroup'
import { SwitchRow } from '@/components/SwitchRow'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import type { PackageFormInput } from '../package-form'
import { usePackageTypeOptions } from '../usePackagesQueries'

import { FormSection } from './FormSection'
import { FormTextField } from './FormTextField'

/** Luật xếp riêng của kiện. Kiện có loại thì tải trên để trống là theo loại, và loại dễ vỡ thì công tắc của kiện không gỡ được: màn nói rõ. */
export function PackageRuleFields() {
  const t = useT()
  const format = useFormat()
  const { colors } = useTheme()
  const query = usePackageTypeOptions()
  const typeId = useWatch<PackageFormInput, 'typeId'>({ name: 'typeId' })
  const type = query.data?.find((item) => item.id === typeId)
  const { field: fragile } = useController<PackageFormInput, 'fragile'>({ name: 'fragile' })

  const typeLimit = type?.fragile === true ? 0 : (type?.maxStackWeightKg ?? null)
  const limit =
    typeLimit === null
      ? t('companyPackages.form.topLoadUnlimited')
      : typeLimit === 0
        ? t('companyPackages.types.noStack')
        : format.weight(typeLimit)

  return (
    <FormSection title={t('companyPackages.form.sections.rules')}>
      <UprightChoice />
      <SwitchRow label={t('companyPackages.form.fragile')} value={fragile.value} onChange={fragile.onChange} />
      <AppText color={colors.text2}>
        {t(type?.fragile === true ? 'companyPackages.form.typeFragile' : 'companyPackages.form.fragileHint')}
      </AppText>
      <FormTextField
        name="maxTopLoad"
        label={t('companyPackages.form.maxTopLoad')}
        hint={type === undefined ? t('companyPackages.form.maxTopLoadHint') : t('companyPackages.form.maxTopLoadTypeHint', { limit })}
        keyboardType="decimal-pad"
      />
    </FormSection>
  )
}

/** "Luôn giữ thẳng đứng": chưa cấu hình khác với "Không". */
function UprightChoice() {
  const t = useT()
  const { field } = useController<PackageFormInput, 'uprightOnly'>({ name: 'uprightOnly' })
  return (
    <ChoiceGroup
      label={t('companyPackages.form.uprightOnly')}
      choices={[
        { value: 'unset', label: t('companyPackages.form.ruleUnset') },
        { value: 'true', label: t('companyPackages.form.ruleYes') },
        { value: 'false', label: t('companyPackages.form.ruleNo') },
      ]}
      value={field.value === null ? 'unset' : String(field.value)}
      onChange={(value) => field.onChange(value === 'unset' ? null : value === 'true')}
    />
  )
}
