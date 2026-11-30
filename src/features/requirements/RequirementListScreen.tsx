import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useState } from 'react'

import { FilterChips, type FilterChip } from '@/components/FilterChips'
import { IconButton } from '@/components/IconButton'
import { PagedList } from '@/components/PagedList'
import { Screen } from '@/components/Screen'
import { TextField } from '@/components/TextField'
import { WorkActions } from '@/features/assistant/WorkActions'
import { useFormat, useT } from '@/lib/i18n'
import { REQUIREMENT_PRIORITIES, type RequirementPriority, type RequirementStatus } from '@/lib/mock-db'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

import { RequirementCard } from './RequirementCard'
import { useRequirements, useRequirementsCapabilities } from './useRequirementsQueries'

const ANY = 'ANY'

/**
 * Yêu cầu giao của công ty (như màn `/yeu-cau-giao` của web), chỉ để xem: tìm, lọc theo trạng thái và ưu tiên, hạn gần nhất trước, cuộn
 * tới đâu đọc tới đó. Lập, sửa, gia hạn, đưa vào chuyến là việc của điều phối viên ở bản web.
 */
export function RequirementListScreen() {
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const { statuses } = useRequirementsCapabilities()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<RequirementStatus | null>(null)
  const [priority, setPriority] = useState<RequirementPriority | null>(null)
  const keyword = useDebouncedValue(search.trim())
  const list = useRequirements({ search: keyword, status, priority })
  const back = () => (router.canGoBack() ? router.back() : router.replace('/overview'))

  function clearFilters() {
    setSearch('')
    setStatus(null)
    setPriority(null)
  }

  const statusChips: FilterChip<RequirementStatus | typeof ANY>[] = [
    { value: ANY, label: t('companyRequirements.list.anyStatus') },
    ...statuses.map((value) => ({ value, label: t(`companyTrips.requirements.status.${value}`) })),
  ]
  const priorityChips: FilterChip<RequirementPriority | typeof ANY>[] = [
    { value: ANY, label: t('companyRequirements.list.anyPriority') },
    ...REQUIREMENT_PRIORITIES.map((value) => ({ value, label: t(`companyTrips.priority.${value}`) })),
  ]

  return (
    <Screen
      title={t('companyRequirements.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/yeu-cau-giao" title={t('companyRequirements.title')} />}>
      <PagedList
        list={list}
        renderItem={(item) => <RequirementCard item={item} />}
        filtered={keyword !== '' || status !== null || priority !== null}
        onClearFilters={clearFilters}
        loadingLabel={t('companyRequirements.list.loading')}
        empty={{ title: t('companyRequirements.list.emptyTitle'), description: t('companyRequirements.list.emptyDescription') }}
        filters={
          <>
            <TextField
              label={t('companyRequirements.list.search')}
              placeholder={t('companyRequirements.list.searchPlaceholder')}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            <FilterChips
              label={t('companyRequirements.list.statusFilter')}
              chips={statusChips}
              selected={status ?? ANY}
              onPress={(value) => setStatus(value === ANY ? null : value)}
              formatCount={format.integer}
            />
            <FilterChips
              label={t('companyRequirements.list.priorityFilter')}
              chips={priorityChips}
              selected={priority ?? ANY}
              onPress={(value) => setPriority(value === ANY ? null : value)}
              formatCount={format.integer}
            />
          </>
        }
      />
    </Screen>
  )
}
