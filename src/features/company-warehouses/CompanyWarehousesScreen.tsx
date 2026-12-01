import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'

import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateView'
import { WorkActions } from '@/features/assistant/WorkActions'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useManualRefresh } from '@/lib/useManualRefresh'

import { COMPANY_WAREHOUSES_KEY, useCompanyWarehouses } from './useCompanyWarehousesQueries'
import { WarehouseCard } from './WarehouseCard'

/**
 * Kho bãi của công ty (như màn `/quan-ly-kho` của web), chỉ để xem: từng kho kèm người được gán. Thêm, sửa kho, đặt kho mặc định và gán
 * nhân viên ở bản web. Kéo xuống đọc lại cả danh sách lẫn phân công của từng kho.
 */
export function CompanyWarehousesScreen() {
  const t = useT()
  const router = useRouter()
  const queryClient = useQueryClient()
  const query = useCompanyWarehouses()
  const refresh = useManualRefresh(() => queryClient.invalidateQueries({ queryKey: COMPANY_WAREHOUSES_KEY }))
  const { data } = query
  const back = () => (router.canGoBack() ? router.back() : router.replace('/overview'))

  return (
    <Screen
      title={t('companyWarehouses.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/quan-ly-kho" title={t('companyWarehouses.title')} />}
      scroll={data !== undefined}
      refresh={refresh}>
      {data !== undefined ? (
        <>
          {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
          {data.length === 0 ? (
            <EmptyState title={t('companyWarehouses.emptyTitle')} description={t('companyWarehouses.emptyDescription')} />
          ) : (
            data.map((warehouse) => <WarehouseCard key={warehouse.id} warehouse={warehouse} />)
          )}
        </>
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('companyWarehouses.loading')} shape="list" fill />
      )}
    </Screen>
  )
}
