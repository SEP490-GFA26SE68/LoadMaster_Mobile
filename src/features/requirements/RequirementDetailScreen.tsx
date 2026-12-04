import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'

import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { WorkActions } from '@/features/assistant/WorkActions'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useManualRefresh } from '@/lib/useManualRefresh'

import { RequirementFactsCard } from './RequirementFactsCard'
import { RequirementPackagesCard } from './RequirementPackagesCard'
import { REQUIREMENT_LIST } from './requirement-routes'
import { useRequirement } from './useRequirementsQueries'

/**
 * Chi tiết một yêu cầu giao (như `RequirementDetailDialog` của web), chỉ để xem: thông tin, chuyến đang giữ, danh sách kiện. Lỗi đọc lại
 * khi đã có dữ liệu thì giữ dữ liệu, kèm một dải lỗi ở đầu.
 */
export function RequirementDetailScreen({ requirementId }: { readonly requirementId: string }) {
  const t = useT()
  const router = useRouter()
  const query = useRequirement(requirementId)
  const refresh = useManualRefresh(query.refetch)
  const title = t('companyRequirements.detail.title', { id: requirementId })
  const back = () => (router.canGoBack() ? router.back() : router.replace(REQUIREMENT_LIST))
  const { data } = query

  return (
    <Screen
      title={title}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/yeu-cau-giao" title={title} />}
      scroll={data !== undefined}
      refresh={refresh}>
      {data !== undefined ? (
        <>
          {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
          <RequirementFactsCard detail={data} />
          <RequirementPackagesCard requirementId={requirementId} packageIds={data.packageIds} />
        </>
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('companyRequirements.detail.loading')} shape="detail" fill />
      )}
    </Screen>
  )
}
