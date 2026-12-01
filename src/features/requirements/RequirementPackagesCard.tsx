import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { LoadingState } from '@/components/StateView'
import { PackageCard } from '@/features/packages/PackageCard'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'

import { useRequirementPackages } from './useRequirementsQueries'

type Props = { requirementId: string; packageIds: readonly string[] }

/** Kiện của yêu cầu, đọc từng lô khi người xem bấm "Xem thêm kiện"; chạm một kiện mở chi tiết kiện. */
export function RequirementPackagesCard({ requirementId, packageIds }: Props) {
  const { colors } = useTheme()
  const t = useT()
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('companyRequirements.detail.packages')}
      </AppText>
      {packageIds.length === 0 ? (
        <AppText color={colors.text2}>{t('companyRequirements.detail.noPackages')}</AppText>
      ) : (
        <Packages requirementId={requirementId} packageIds={packageIds} />
      )}
    </Card>
  )
}

function Packages({ requirementId, packageIds }: Props) {
  const { colors } = useTheme()
  const t = useT()
  const { items, error, moreError, loadingMore, hasMore, loadMore, refetch } = useRequirementPackages(requirementId, packageIds)
  const problem = error ?? moreError

  if (items === undefined) {
    if (error === null) return <LoadingState label={t('companyRequirements.detail.packagesLoading')} />
    return (
      <>
        <Banner tone="danger">{dataErrorMessage(error, t)}</Banner>
        <Button variant="secondary" onPress={() => void refetch()}>
          {t('common.retry')}
        </Button>
      </>
    )
  }
  return (
    <>
      {items.length === 0 && !hasMore ? <AppText color={colors.text2}>{t('companyRequirements.detail.packagesGone')}</AppText> : null}
      <View>
        {items.map((item) => (
          <PackageCard key={item.id} item={item} flat />
        ))}
      </View>
      {problem === null ? null : <Banner tone="danger">{dataErrorMessage(problem, t)}</Banner>}
      {hasMore ? (
        <Button variant="secondary" loading={loadingMore} onPress={loadMore}>
          {t(moreError === null ? 'companyRequirements.detail.more' : 'common.retry')}
        </Button>
      ) : null}
    </>
  )
}
