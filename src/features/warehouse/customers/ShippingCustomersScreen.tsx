import { ArrowLeft } from 'lucide-react-native'
import { useState } from 'react'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateView'
import { WorkActions } from '@/features/assistant/WorkActions'
import { useBackToPackages } from '@/features/packages/useBackToPackages'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useManualRefresh } from '@/lib/useManualRefresh'
import { useTheme } from '@/theme/theme'

import { ShippingCustomerCard } from './ShippingCustomerCard'
import { useShippingCustomers } from './useShippingCustomersQueries'

/**
 * Khách gửi hàng của nhân viên kho (như màn `/kho-khach-hang` của web), chỉ để xem: từng khách kèm tiến độ nhận kiện của các yêu cầu giao.
 * Mỗi lúc mở một khách.
 */
export function ShippingCustomersScreen() {
  const { colors } = useTheme()
  const t = useT()
  const query = useShippingCustomers()
  const refresh = useManualRefresh(() => query.refetch())
  const back = useBackToPackages()
  const [openId, setOpenId] = useState<string | null>(null)
  const { data } = query

  return (
    <Screen
      title={t('warehouseCustomers.title')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/kho-khach-hang" title={t('warehouseCustomers.title')} />}
      scroll={data !== undefined}
      refresh={refresh}>
      {data !== undefined ? (
        <>
          {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
          {data.length === 0 ? (
            <EmptyState title={t('warehouseCustomers.empty')} description={t('warehouseCustomers.emptyDescription')} />
          ) : (
            <>
              <AppText color={colors.text2}>{t('warehouseCustomers.description')}</AppText>
              {data.map((customer) => (
                <ShippingCustomerCard
                  key={customer.id}
                  customer={customer}
                  expanded={customer.id === openId}
                  onToggle={() => setOpenId((current) => (current === customer.id ? null : customer.id))}
                />
              ))}
            </>
          )}
        </>
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('warehouseCustomers.loading')} shape="list" fill />
      )}
    </Screen>
  )
}
