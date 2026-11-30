import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'

import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { WorkActions } from '@/features/assistant/WorkActions'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useManualRefresh } from '@/lib/useManualRefresh'

import { PackageFactsCard } from './PackageFactsCard'
import { PackageHistoryCard } from './PackageHistoryCard'
import { PACKAGE_LIST } from './package-routes'
import { usePackage, usePackageHistory } from './usePackagesQueries'

/**
 * Chi tiết một kiện (như khung chi tiết của màn Kho kiện ở web), chỉ để xem: thông tin, cờ, yêu cầu giao và chuyến đang giữ kiện, lịch sử.
 * Lỗi đọc lại khi đã có dữ liệu thì giữ dữ liệu, kèm một dải lỗi ở đầu.
 */
export function PackageDetailScreen({ packageId }: { readonly packageId: string }) {
  const t = useT()
  const router = useRouter()
  const query = usePackage(packageId)
  const history = usePackageHistory(packageId)
  const refresh = useManualRefresh(() => Promise.all([query.refetch(), history.refetch()]))
  const { data } = query
  const title = data === undefined ? t('companyPackages.detail.loadingTitle') : t('companyPackages.detail.title', { code: data.packageCode })
  const back = () => (router.canGoBack() ? router.back() : router.replace(PACKAGE_LIST))

  return (
    <Screen
      title={title}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/kien-hang" title={title} />}
      scroll={data !== undefined}
      refresh={refresh}>
      {data !== undefined ? (
        <>
          {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
          <PackageFactsCard detail={data} />
          <PackageHistoryCard history={history} />
        </>
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('companyPackages.detail.loading')} />
      )}
    </Screen>
  )
}
