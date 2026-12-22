import { useController } from 'react-hook-form'

import { ChoiceGroup } from '@/components/ChoiceGroup'
import { HANDLING_CLASSES } from '@/domain/models'
import { useT } from '@/lib/i18n'

import type { PackageFormInput } from '../package-form'
import { usePackagesCapabilities } from '../usePackagesQueries'

import { FormSection } from './FormSection'
import { FormTextField } from './FormTextField'
import { PackageRuleFields } from './PackageRuleFields'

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
      {cargoNotes ? <PackageRuleFields /> : null}
    </>
  )
}
