import { useRouter } from 'expo-router'
import { ArrowLeft, Plus } from 'lucide-react-native'
import { useState } from 'react'

import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { PagedList } from '@/components/PagedList'
import { Screen } from '@/components/Screen'
import { TextField } from '@/components/TextField'
import { useT } from '@/lib/i18n'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

import { PACKAGE_TYPE_NEW } from '../package-routes'
import { useBackToPackages } from '../useBackToPackages'

import { PackageTypeCard } from './PackageTypeCard'
import { usePackageTypes } from './usePackageTypesQueries'

/** Danh mục loại kiện của công ty (như `/loai-kien` của web), theo tên; chạm một loại để sửa hay xoá. */
export function PackageTypeListScreen() {
  const t = useT()
  const router = useRouter()
  const back = useBackToPackages()
  const [search, setSearch] = useState('')
  const keyword = useDebouncedValue(search.trim())
  const list = usePackageTypes({ search: keyword })

  return (
    <Screen
      title={t('companyPackages.types.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      footer={
        <Button icon={Plus} write onPress={() => router.push(PACKAGE_TYPE_NEW)}>
          {t('companyPackages.types.add')}
        </Button>
      }>
      <PagedList
        list={list}
        renderItem={(item) => <PackageTypeCard item={item} />}
        filtered={keyword !== ''}
        onClearFilters={() => setSearch('')}
        loadingLabel={t('companyPackages.types.loading')}
        empty={{ title: t('companyPackages.types.emptyTitle'), description: t('companyPackages.types.emptyDescription') }}
        filters={
          <TextField
            label={t('companyPackages.types.search')}
            placeholder={t('companyPackages.types.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        }
      />
    </Screen>
  )
}
