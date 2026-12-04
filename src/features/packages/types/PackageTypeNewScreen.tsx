import { ArrowLeft, Plus } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { useFormat, useT } from '@/lib/i18n'

import { emptyPackageTypeForm } from './package-type-form'
import type { PackageTypeItem } from './package-types-model'
import { PackageTypeForm } from './PackageTypeForm'
import { useBackToPackageTypes } from './useBackToPackageTypes'
import { useCreatePackageType } from './usePackageTypesQueries'

/** Thêm loại kiện; ghi xong màn nói loại vừa ghi, thêm loại khác hoặc về danh mục. */
export function PackageTypeNewScreen() {
  const t = useT()
  const back = useBackToPackageTypes()
  const create = useCreatePackageType()
  const [added, setAdded] = useState<PackageTypeItem | null>(null)

  if (added !== null) return <TypeAdded item={added} onAgain={() => setAdded(null)} back={back} />
  return (
    <PackageTypeForm
      title={t('companyPackages.types.add')}
      submitLabel={t('companyPackages.types.add')}
      defaults={emptyPackageTypeForm()}
      pending={create.isPending}
      error={create.error}
      onSubmit={(values) => create.mutate(values, { onSuccess: setAdded })}
      back={back}
    />
  )
}

function TypeAdded({ item, onAgain, back }: { item: PackageTypeItem; onAgain: () => void; back: () => void }) {
  const t = useT()
  const format = useFormat()
  return (
    <Screen
      title={t('companyPackages.types.added.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      scroll
      footer={
        <>
          <Button icon={Plus} onPress={onAgain}>
            {t('companyPackages.types.added.again')}
          </Button>
          <Button variant="secondary" onPress={back}>
            {t('companyPackages.types.added.back')}
          </Button>
        </>
      }>
      <View accessibilityLiveRegion="polite">
        <Card>
          <AppText variant="heading" accessibilityRole="header">
            {t('companyPackages.types.added.message', { name: item.name })}
          </AppText>
          <AppText>{`${format.dimensions(item.lengthCm, item.widthCm, item.heightCm)} · ${format.weight(item.weightKg)}`}</AppText>
        </Card>
      </View>
    </Screen>
  )
}
