import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useState } from 'react'

import { FilterChips, type FilterChip } from '@/components/FilterChips'
import { IconButton } from '@/components/IconButton'
import { PagedList } from '@/components/PagedList'
import { Screen } from '@/components/Screen'
import { TextField } from '@/components/TextField'
import { HANDLING_CLASSES, type HandlingClass } from '@/domain/models'
import { WorkActions } from '@/features/assistant/WorkActions'
import { useFormat, useT } from '@/lib/i18n'
import type { PackageFlag, PackageStatus } from '@/lib/mock-db'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

import { PackageCard } from './PackageCard'
import { usePackages, usePackagesCapabilities } from './usePackagesQueries'

const ANY = 'ANY'

/**
 * Kho kiện của công ty (như màn `/kien-hang` của web), chỉ để xem: tìm, lọc theo trạng thái, loại hàng và cờ (cờ chỉ khi nguồn lọc được),
 * mới nhất trước, cuộn tới đâu đọc tới đó. Thêm, nhập file, sửa, gỡ cờ, in nhãn là việc của kho và điều phối viên.
 */
export function PackageListScreen() {
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const { statuses, flags } = usePackagesCapabilities()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<PackageStatus | null>(null)
  const [handlingClass, setHandlingClass] = useState<HandlingClass | null>(null)
  const [flag, setFlag] = useState<PackageFlag | null>(null)
  const keyword = useDebouncedValue(search.trim())
  const list = usePackages({ search: keyword, status, handlingClass, flag })
  const back = () => (router.canGoBack() ? router.back() : router.replace('/overview'))

  function clearFilters() {
    setSearch('')
    setStatus(null)
    setHandlingClass(null)
    setFlag(null)
  }

  const statusChips: FilterChip<PackageStatus | typeof ANY>[] = [
    { value: ANY, label: t('companyPackages.list.anyStatus') },
    ...statuses.map((value) => ({ value, label: t(`common.packageStatuses.${value}`) })),
  ]
  const classChips: FilterChip<HandlingClass | typeof ANY>[] = [
    { value: ANY, label: t('companyPackages.list.anyClass') },
    ...HANDLING_CLASSES.map((value) => ({ value, label: t(`common.handlingClasses.${value}`) })),
  ]
  const flagChips: FilterChip<PackageFlag | typeof ANY>[] = [
    { value: ANY, label: t('companyPackages.list.anyFlag') },
    ...flags.map((value) => ({ value, label: t(`common.packageFlags.${value}`) })),
  ]

  return (
    <Screen
      title={t('companyPackages.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/kien-hang" title={t('companyPackages.title')} />}>
      <PagedList
        list={list}
        renderItem={(item) => <PackageCard item={item} />}
        filtered={keyword !== '' || status !== null || handlingClass !== null || flag !== null}
        onClearFilters={clearFilters}
        loadingLabel={t('companyPackages.list.loading')}
        empty={{ title: t('companyPackages.list.emptyTitle'), description: t('companyPackages.list.emptyDescription') }}
        filters={
          <>
            <TextField
              label={t('companyPackages.list.search')}
              placeholder={t('companyPackages.list.searchPlaceholder')}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            <FilterChips
              label={t('companyPackages.list.statusFilter')}
              chips={statusChips}
              selected={status ?? ANY}
              onPress={(value) => setStatus(value === ANY ? null : value)}
              formatCount={format.integer}
            />
            <FilterChips
              label={t('companyPackages.list.classFilter')}
              chips={classChips}
              selected={handlingClass ?? ANY}
              onPress={(value) => setHandlingClass(value === ANY ? null : value)}
              formatCount={format.integer}
            />
            {flags.length === 0 ? null : (
              <FilterChips
                label={t('companyPackages.list.flagFilter')}
                chips={flagChips}
                selected={flag ?? ANY}
                onPress={(value) => setFlag(value === ANY ? null : value)}
                formatCount={format.integer}
              />
            )}
          </>
        }
      />
    </Screen>
  )
}
