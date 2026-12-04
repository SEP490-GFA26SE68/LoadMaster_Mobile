import { useState } from 'react'

import { useT } from '@/lib/i18n'

import { PackageForm } from './form/PackageForm'
import { PackagesAdded } from './form/PackagesAdded'
import { emptyPackageForm, type PackageFormInput } from './package-form'
import type { PackageItem } from './packages-model'
import { useBackToPackages } from './useBackToPackages'
import { useCreatePackages } from './usePackagesQueries'

/**
 * Thêm kiện vào kho kiện. Thêm xong màn nói mã vừa ghi; "Thêm kiện khác" mở lại form với các ô vừa nhập, trừ mã và số kiện — hàng của một
 * chuyến nhập kho thường cùng loại, cùng điểm đến.
 */
export function PackageNewScreen() {
  const t = useT()
  const back = useBackToPackages()
  const create = useCreatePackages()
  const [defaults, setDefaults] = useState<PackageFormInput>(emptyPackageForm)
  const [added, setAdded] = useState<readonly PackageItem[] | null>(null)

  if (added !== null) return <PackagesAdded items={added} onAgain={() => setAdded(null)} back={back} />
  return (
    <PackageForm
      mode="create"
      title={t('companyPackages.form.newTitle')}
      submitLabel={t('companyPackages.form.submitNew')}
      defaults={defaults}
      pending={create.isPending}
      error={create.error}
      onSubmit={(values, input) =>
        create.mutate(values, {
          onSuccess: (items) => {
            setDefaults({ ...input, packageCode: '', quantity: '1' })
            setAdded(items)
          },
        })
      }
      back={back}
    />
  )
}
