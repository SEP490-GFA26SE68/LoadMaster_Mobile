import { useController } from 'react-hook-form'

import { ChoiceGroup } from '@/components/ChoiceGroup'
import { HANDLING_CLASSES } from '@/domain/models'
import { useT } from '@/lib/i18n'

import type { PackageFormInput } from '../package-form'
import { usePackagesCapabilities } from '../usePackagesQueries'

import { FormSection } from './FormSection'
import { FormTextField } from './FormTextField'

/** Loại hàng, điểm đến và — khi nguồn có — ghi chú cùng luật xếp riêng của kiện. */
export function PackageCargoFields() {
  const t = useT()
  const { cargoNotes } = usePackagesCapabilities()
  const { field } = useController<PackageFormInput, 'handlingClass'>({ name: 'handlingClass' })
  return (
    <>
      <FormSection title={t('companyPackages.form.sections.cargo')}>
        <FormTextField name="destination" label={t('lookup.fields.destination')} />
        <ChoiceGroup
          label={t('lookup.fields.handlingClass')}
          choices={HANDLING_CLASSES.map((value) => ({ value, label: t(`common.handlingClasses.${value}`) }))}
          value={field.value}
          onChange={field.onChange}
        />
        {cargoNotes ? <FormTextField name="note" label={t('companyPackages.detail.note')} multiline /> : null}
      </FormSection>
      {cargoNotes ? (
        <FormSection title={t('companyPackages.form.sections.rules')}>
          <RuleChoice name="uprightOnly" />
          <RuleChoice name="stackable" />
          <RuleChoice name="mustLoad" />
          <FormTextField
            name="maxTopLoad"
            label={t('companyPackages.form.maxTopLoad')}
            hint={t('companyPackages.form.maxTopLoadHint')}
            keyboardType="decimal-pad"
          />
        </FormSection>
      ) : null}
    </>
  )
}

function RuleChoice({ name }: { name: 'uprightOnly' | 'stackable' | 'mustLoad' }) {
  const t = useT()
  const { field } = useController<PackageFormInput, typeof name>({ name })
  return <ChoiceGroup label={t(`companyPackages.form.${name}`)}
    choices={[
      { value: 'unset', label: t('companyPackages.form.ruleUnset') },
      { value: 'true', label: t('companyPackages.form.ruleYes') },
      { value: 'false', label: t('companyPackages.form.ruleNo') },
    ]}
    value={field.value === null ? 'unset' : String(field.value)}
    onChange={(value) => field.onChange(value === 'unset' ? null : value === 'true')} />
}
