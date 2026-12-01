import { useController, useFormContext } from 'react-hook-form'

import { PickerField } from '@/components/PickerField'
import type { Formatter } from '@/lib/format'
import { dataErrorMessage, useFormat, useT, type TFunction } from '@/lib/i18n'

import type { PackageFormInput } from '../package-form'
import type { PendingRequirement } from '../packages-model'
import { usePackagesCapabilities, usePendingRequirements } from '../usePackagesQueries'

import { FormSection } from './FormSection'
import { FormTextField, packageErrorText } from './FormTextField'

/** Kiện là kiện nào: yêu cầu giao (máy chủ, lúc thêm), mã, tên hàng, số kiện. */
export function PackageIdentityFields({ creating }: { creating: boolean }) {
  const t = useT()
  const { requiresRequirement, cargoNotes } = usePackagesCapabilities()
  return (
    <FormSection title={t('companyPackages.form.sections.identity')}>
      {creating && requiresRequirement ? <RequirementField /> : null}
      <FormTextField
        name="packageCode"
        label={t('companyPackages.form.code')}
        code
        autoCapitalize="characters"
        autoCorrect={false}
        {...(creating ? { hint: t('companyPackages.form.codeHint') } : {})}
      />
      {cargoNotes ? <FormTextField name="name" label={t('companyPackages.detail.name')} /> : null}
      {creating ? <FormTextField name="quantity" label={t('companyPackages.form.quantity')} keyboardType="number-pad" /> : null}
    </FormSection>
  )
}

/** Chọn yêu cầu thì điểm đến theo yêu cầu, trừ khi người dùng đã tự gõ điểm đến khác. */
function RequirementField() {
  const t = useT()
  const format = useFormat()
  const query = usePendingRequirements(true)
  const { field, fieldState } = useController<PackageFormInput, 'requirementId'>({ name: 'requirementId' })
  const { getValues, setValue } = useFormContext<PackageFormInput>()
  const find = (id: string | null) => query.data?.find((item) => item.id === id)

  const handleChange = (id: string) => {
    const typed = getValues('destination').trim()
    const next = find(id)
    if (next !== undefined && (typed === '' || typed === find(field.value)?.destination)) {
      setValue('destination', next.destination, { shouldValidate: fieldState.invalid })
    }
    field.onChange(id)
  }

  return (
    <PickerField
      label={t('companyPackages.form.requirement')}
      placeholder={t('companyPackages.form.requirementPlaceholder')}
      options={query.data?.map((item) => ({
        value: item.id,
        label: t('companyPackages.form.requirementName', { id: item.id, destination: item.destination }),
        description: describe(item, t, format),
      }))}
      value={field.value ?? undefined}
      onChange={handleChange}
      loadingLabel={t('companyPackages.form.requirementsLoading')}
      loadError={query.isError ? dataErrorMessage(query.error, t) : undefined}
      onRetry={() => void query.refetch()}
      empty={t('companyPackages.form.noRequirements')}
      error={packageErrorText(t, fieldState.error?.message)}
    />
  )
}

function describe({ customerName, deadline, expectedCount, receivedCount }: PendingRequirement, t: TFunction, format: Formatter) {
  const received = format.integer(receivedCount)
  const counts =
    expectedCount === null
      ? t('companyPackages.form.requirementReceived', { received })
      : t('companyPackages.form.requirementCounts', { received, expected: format.integer(expectedCount) })
  const due = deadline === null ? null : t('companyPackages.form.requirementDeadline', { time: format.time(deadline), date: format.date(deadline) })
  return [customerName, counts, due].filter((part) => part !== null).join(' · ')
}
