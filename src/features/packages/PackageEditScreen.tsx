import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'

import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { PackageForm } from './form/PackageForm'
import { packageFormValues } from './package-form'
import { packagePath } from './package-routes'
import { usePackage, usePackagesCapabilities, useUpdatePackage } from './usePackagesQueries'

/** Sửa kiện còn sửa được (kho kiện của nguồn quyết). Đọc lại từ nguồn trước khi dựng form, để không ghi đè bản người khác vừa sửa. */
export function PackageEditScreen({ packageId }: { packageId: string }) {
  const t = useT()
  const router = useRouter()
  const { editableStatuses } = usePackagesCapabilities()
  const query = usePackage(packageId)
  const update = useUpdatePackage(packageId)
  const back = () => (router.canGoBack() ? router.back() : router.replace(packagePath(packageId)))

  if (query.data !== undefined && query.isFetchedAfterMount && editableStatuses.includes(query.data.status)) {
    const { data } = query
    return (
      <PackageForm
        mode="edit"
        title={t('companyPackages.form.editTitle', { code: data.packageCode })}
        submitLabel={t('companyPackages.form.submitEdit')}
        defaults={packageFormValues(data)}
        savedTopLoadKg={data.rules?.maxTopLoadKg ?? null}
        pending={update.isPending}
        error={update.error}
        onSubmit={(values) => update.mutate(values, { onSuccess: back })}
        back={back}
      />
    )
  }

  return (
    <Screen
      title={t('companyPackages.detail.edit')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}>
      {query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : query.data !== undefined && query.isFetchedAfterMount ? (
        <Banner tone="info">{t('companyPackages.form.notEditable', { status: t(`common.packageStatuses.${query.data.status}`) })}</Banner>
      ) : (
        <LoadingState label={t('companyPackages.detail.loading')} shape="detail" fill />
      )}
    </Screen>
  )
}
