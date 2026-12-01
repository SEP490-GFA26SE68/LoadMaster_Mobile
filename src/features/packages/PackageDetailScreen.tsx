import { useRouter } from 'expo-router'
import { ArrowLeft, Pencil } from 'lucide-react-native'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { WorkActions } from '@/features/assistant/WorkActions'
import { useCan } from '@/features/auth/AuthProvider'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useManualRefresh } from '@/lib/useManualRefresh'

import { LabelButton } from './labels/LabelButton'
import { useCanPrintLabels } from './labels/useLabelPdf'
import { packageEditPath } from './package-routes'
import { PackageFactsCard } from './PackageFactsCard'
import { PackageHistoryCard } from './PackageHistoryCard'
import type { PackageDetail } from './packages-model'
import { useBackToPackages } from './useBackToPackages'
import { usePackage, usePackageHistory, usePackagesCapabilities } from './usePackagesQueries'

/**
 * Chi tiết một kiện (như khung chi tiết của màn Kho kiện ở web): thông tin, cờ, yêu cầu giao và chuyến đang giữ kiện, lịch sử. Nhân viên kho
 * in nhãn và sửa kiện ở đây; quản lý công ty chỉ xem. Lỗi đọc lại khi đã có dữ liệu thì giữ dữ liệu, kèm một dải lỗi ở đầu.
 */
export function PackageDetailScreen({ packageId }: { readonly packageId: string }) {
  const t = useT()
  const query = usePackage(packageId)
  const history = usePackageHistory(packageId)
  const refresh = useManualRefresh(() => Promise.all([query.refetch(), history.refetch()]))
  const { data } = query
  const title = data === undefined ? t('companyPackages.detail.loadingTitle') : t('companyPackages.detail.title', { code: data.packageCode })
  const back = useBackToPackages()
  const actions = usePackageActions(data)

  return (
    <Screen
      title={title}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}
      actions={<WorkActions page="/kien-hang" title={title} />}
      scroll={data !== undefined}
      refresh={refresh}
      footer={actions}>
      {data !== undefined ? (
        <>
          {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
          <PackageFactsCard detail={data} />
          <PackageHistoryCard history={history} />
        </>
      ) : query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('companyPackages.detail.loading')} shape="detail" fill />
      )}
    </Screen>
  )
}

/** Nút của kiện ở chân màn; không có nút nào thì không có chân màn. In nhãn là việc hay làm nhất nên là nút chính. */
function usePackageActions(detail: PackageDetail | undefined) {
  const t = useT()
  const router = useRouter()
  const can = useCan()
  const canPrint = useCanPrintLabels()
  const { editableStatuses } = usePackagesCapabilities()
  if (detail === undefined) return undefined
  const canEdit = can('packages.manage') && editableStatuses.includes(detail.status)
  if (!canPrint && !canEdit) return undefined
  return (
    <>
      <LabelButton variant="primary" source={{ packageIds: [detail.id] }} fileStem={detail.packageCode}>
        {t('companyPackages.labels.print')}
      </LabelButton>
      {canEdit ? (
        <Button icon={Pencil} variant={canPrint ? 'secondary' : 'primary'} write onPress={() => router.push(packageEditPath(detail.id))}>
          {t('companyPackages.detail.edit')}
        </Button>
      ) : null}
    </>
  )
}
