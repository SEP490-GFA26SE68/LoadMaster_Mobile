import { useRouter } from 'expo-router'
import { ArrowLeft, Boxes, Plus, Users } from 'lucide-react-native'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/Button'
import { FilterChips, type FilterChip } from '@/components/FilterChips'
import { IconButton } from '@/components/IconButton'
import { PagedList } from '@/components/PagedList'
import { Screen } from '@/components/Screen'
import { TextField } from '@/components/TextField'
import { HANDLING_CLASSES, type HandlingClass } from '@/domain/models'
import { WorkActions } from '@/features/assistant/WorkActions'
import { useCan } from '@/features/auth/AuthProvider'
import { useShippingCustomersCapabilities, WAREHOUSE_CUSTOMERS } from '@/features/warehouse/customers/useShippingCustomersQueries'
import { useFormat, useT } from '@/lib/i18n'
import type { PackageFlag, PackageStatus } from '@/lib/mock-db'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { space } from '@/theme/tokens'

import { toggleSelected } from './labels/label-selection'
import { SelectionFooter } from './labels/SelectionFooter'
import { useCanPrintLabels } from './labels/useLabelPdf'
import { PACKAGE_NEW, PACKAGE_TYPES } from './package-routes'
import { PackageCard } from './PackageCard'
import { usePackages, usePackagesCapabilities } from './usePackagesQueries'

const ANY = 'ANY'

/**
 * Kho kiện của công ty (như màn `/kien-hang` của web): tìm, lọc theo trạng thái, loại hàng và cờ (cờ chỉ khi nguồn lọc được), mới nhất
 * trước, cuộn tới đâu đọc tới đó. Nhân viên kho (màn là tab, không có nút quay lại) thêm kiện, chọn kiện để in nhãn, mở danh mục loại kiện và
 * khách gửi hàng (khi nguồn có); quản lý công ty chỉ xem. Nhập file và gỡ cờ ở bản web.
 */
export function PackageListScreen({ tab = false }: { tab?: boolean }) {
  const t = useT()
  const format = useFormat()
  const router = useRouter()
  const can = useCan()
  const canPrint = useCanPrintLabels()
  const { statuses, flags, editableStatuses } = usePackagesCapabilities()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<PackageStatus | null>(null)
  const [handlingClass, setHandlingClass] = useState<HandlingClass | null>(null)
  const [flag, setFlag] = useState<PackageFlag | null>(null)
  /** Kiện đã chọn để in nhãn, giữ nguyên khi đổi bộ lọc; `null` là không ở chế độ chọn. */
  const [selected, setSelected] = useState<readonly string[] | null>(null)
  const canAdd = can('packages.manage') && editableStatuses.length > 0
  const hasCustomers = useShippingCustomersCapabilities().customers && can('warehouse.operate')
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

  const listActions =
    canAdd || canPrint ? (
      <View style={styles.actions}>
        {canAdd ? (
          <Button icon={Plus} write style={styles.action} onPress={() => router.push(PACKAGE_NEW)}>
            {t('companyPackages.list.add')}
          </Button>
        ) : null}
        {canPrint ? (
          <Button variant="secondary" style={styles.action} onPress={() => setSelected([])}>
            {t('companyPackages.select.start')}
          </Button>
        ) : null}
      </View>
    ) : undefined

  return (
    <Screen
      title={t('companyPackages.title')}
      leading={tab ? undefined : <IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/kien-hang" title={t('companyPackages.title')} />}
      footer={selected === null ? listActions : <SelectionFooter selected={selected} onStop={() => setSelected(null)} />}>
      <PagedList
        list={list}
        renderItem={(item) => (
          <PackageCard
            item={item}
            selection={
              selected === null
                ? undefined
                : {
                    checked: selected.includes(item.id),
                    onToggle: () => setSelected((current) => (current === null ? null : toggleSelected(current, item.id))),
                  }
            }
          />
        )}
        filtered={keyword !== '' || status !== null || handlingClass !== null || flag !== null}
        onClearFilters={clearFilters}
        loadingLabel={t('companyPackages.list.loading')}
        empty={{ title: t('companyPackages.list.emptyTitle'), description: t('companyPackages.list.emptyDescription') }}
        filters={
          <>
            {selected === null && (canAdd || hasCustomers) ? (
              <View style={styles.actions}>
                {canAdd ? (
                  <Button variant="secondary" icon={Boxes} style={styles.action} onPress={() => router.push(PACKAGE_TYPES)}>
                    {t('companyPackages.types.title')}
                  </Button>
                ) : null}
                {hasCustomers ? (
                  <Button variant="secondary" icon={Users} style={styles.action} onPress={() => router.push(WAREHOUSE_CUSTOMERS)}>
                    {t('warehouseCustomers.title')}
                  </Button>
                ) : null}
              </View>
            ) : null}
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

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  action: { flexGrow: 1 },
})
