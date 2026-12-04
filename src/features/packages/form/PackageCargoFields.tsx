import { useController } from 'react-hook-form'

import { ChoiceGroup } from '@/components/ChoiceGroup'
import { SwitchRow } from '@/components/SwitchRow'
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
          <RuleSwitch name="uprightOnly" />
          <RuleSwitch name="stackable" />
          <RuleSwitch name="mustLoad" />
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

function RuleSwitch({ name }: { name: 'uprightOnly' | 'stackable' | 'mustLoad' }) {
  const t = useT()
  const { field } = useController<PackageFormInput, typeof name>({ name })
  return <SwitchRow label={t(`companyPackages.form.${name}`)} value={field.value} onChange={field.onChange} />
}
