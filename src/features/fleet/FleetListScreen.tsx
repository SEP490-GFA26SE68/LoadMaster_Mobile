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
import type { VehicleStatus } from '@/lib/mock-db'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

import { VEHICLE_STATUSES } from './fleet-model'
import { useVehicles, useVehicleTypes } from './useFleetQueries'
import { VehicleCard } from './VehicleCard'
import { vehicleStatusLabel } from './VehicleStatusChip'

const ANY = 'ANY'

/**
 * Đội xe của công ty (như màn `/doi-xe` của web), chỉ để xem: tìm, lọc theo trạng thái và loại xe, sắp theo tên, cuộn tới đâu đọc tới đó.
 * Hàng lọc loại xe chỉ có khi công ty có từ hai loại; danh mục loại đọc lỗi thì màn vẫn dùng được, chỉ thiếu hàng đó. Thêm, sửa xe, bật
 * bảo dưỡng là việc của điều phối viên ở bản web.
 */
export function FleetListScreen() {
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<VehicleStatus | null>(null)
  const [typeId, setTypeId] = useState<string | null>(null)
  const keyword = useDebouncedValue(search.trim())
  const list = useVehicles({ search: keyword, status, typeId })
  const { data: types = [] } = useVehicleTypes()
  const back = () => (router.canGoBack() ? router.back() : router.replace('/overview'))

  function clearFilters() {
    setSearch('')
    setStatus(null)
    setTypeId(null)
  }

  const statusChips: FilterChip<VehicleStatus | typeof ANY>[] = [
    { value: ANY, label: t('companyFleet.list.anyStatus') },
    ...VEHICLE_STATUSES.map((value) => ({ value, label: vehicleStatusLabel(value, t) })),
  ]
  const typeChips: FilterChip<string>[] = [{ value: ANY, label: t('companyFleet.list.anyType') }, ...types.map(({ id, name }) => ({ value: id, label: name }))]

  return (
    <Screen
      title={t('companyFleet.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/doi-xe" title={t('companyFleet.title')} />}>
      <PagedList
        list={list}
        renderItem={(item) => <VehicleCard item={item} />}
        filtered={keyword !== '' || status !== null || typeId !== null}
        onClearFilters={clearFilters}
        loadingLabel={t('companyFleet.list.loading')}
        empty={{ title: t('companyFleet.list.emptyTitle'), description: t('companyFleet.list.emptyDescription') }}
        filters={
          <>
            <TextField
              label={t('companyFleet.list.search')}
              placeholder={t('companyFleet.list.searchPlaceholder')}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
            <FilterChips
              label={t('companyFleet.list.statusFilter')}
              chips={statusChips}
              selected={status ?? ANY}
              onPress={(value) => setStatus(value === ANY ? null : value)}
              formatCount={format.integer}
            />
            {types.length > 1 ? (
              <FilterChips
                label={t('companyFleet.list.typeFilter')}
                chips={typeChips}
                selected={typeId ?? ANY}
                onPress={(value) => setTypeId(value === ANY ? null : value)}
                formatCount={format.integer}
              />
            ) : null}
          </>
        }
      />
    </Screen>
  )
}
