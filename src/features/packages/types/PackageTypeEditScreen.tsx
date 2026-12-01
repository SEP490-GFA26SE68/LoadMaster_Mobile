import { ArrowLeft, Trash2 } from 'lucide-react-native'
import { useState } from 'react'

import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { Sheet } from '@/components/Sheet'
import { ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'

import { packageTypeFormValues } from './package-type-form'
import type { PackageTypeItem } from './package-types-model'
import { PackageTypeForm } from './PackageTypeForm'
import { useBackToPackageTypes } from './useBackToPackageTypes'
import { useDeletePackageType, usePackageType, useUpdatePackageType } from './usePackageTypesQueries'

/** Sửa, xoá một loại kiện. Đọc lại từ nguồn trước khi dựng form, để không ghi đè bản người khác vừa sửa. */
export function PackageTypeEditScreen({ typeId }: { typeId: string }) {
  const t = useT()
  const back = useBackToPackageTypes()
  const query = usePackageType(typeId)
  const update = useUpdatePackageType(typeId)
  /** Số lần mở hộp xoá: mỗi lần mở là một hộp mới, không giữ lỗi của lần trước. */
  const [asked, setAsked] = useState(0)
  const [asking, setAsking] = useState(false)

  if (query.data !== undefined && query.isFetchedAfterMount) {
    const { data } = query
    return (
      <>
        <PackageTypeForm
          title={t('companyPackages.types.editTitle', { name: data.name })}
          submitLabel={t('companyPackages.form.submitEdit')}
          defaults={packageTypeFormValues(data)}
          savedTopLoadCapacity={data.topLoadCapacityKgM2}
          pending={update.isPending}
          error={update.error}
          onSubmit={(values) => update.mutate(values, { onSuccess: back })}
          back={back}>
          <Button
            variant="secondary"
            icon={Trash2}
            write
            disabled={update.isPending}
            onPress={() => {
              setAsked((count) => count + 1)
              setAsking(true)
            }}>
            {t('companyPackages.types.remove.action')}
          </Button>
        </PackageTypeForm>
        <RemoveTypeSheet key={asked} open={asking} item={data} onClose={() => setAsking(false)} onRemoved={back} />
      </>
    )
  }

  return (
    <Screen
      title={t('companyPackages.types.edit')}
      leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}>
      {query.isError ? (
        <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
      ) : (
        <LoadingState label={t('companyPackages.types.loading')} shape="detail" fill />
      )}
    </Screen>
  )
}

type RemoveTypeSheetProps = { open: boolean; item: PackageTypeItem; onClose: () => void; onRemoved: () => void }

/** Hỏi lại trước khi xoá; nguồn từ chối (loại còn kiện dùng) thì hộp nói lý do. */
function RemoveTypeSheet({ open, item, onClose, onRemoved }: RemoveTypeSheetProps) {
  const t = useT()
  const remove = useDeletePackageType(item.id)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      busy={remove.isPending}
      title={t('companyPackages.types.remove.title', { name: item.name })}
      description={t('companyPackages.types.remove.description')}
      footer={
        <>
          <Button variant="secondary" style={{ flex: 1 }} disabled={remove.isPending} onPress={onClose}>
            {t('companyPackages.types.remove.cancel')}
          </Button>
          <Button variant="danger" style={{ flex: 1 }} write loading={remove.isPending} onPress={() => remove.mutate(undefined, { onSuccess: onRemoved })}>
            {t('companyPackages.types.remove.action')}
          </Button>
        </>
      }>
      {remove.error === null ? null : <Banner tone="danger">{dataErrorMessage(remove.error, t)}</Banner>}
    </Sheet>
  )
}
