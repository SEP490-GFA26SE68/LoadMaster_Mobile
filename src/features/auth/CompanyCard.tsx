import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import type { User } from '@/types/user'

import { InfoRow } from './InfoRow'
import { ProfileCard } from './ProfileCard'

/** Trạng thái công ty của máy chủ. Mã lạ thì không hiện mã thô. */
const COMPANY_STATUSES = ['ACTIVE', 'SUSPENDED', 'EXPIRED'] as const

/** Công ty của người đang đăng nhập: chỉ xem, quản trị công ty sửa ở bản web. */
export function CompanyCard({ user }: { readonly user: User }) {
  const { colors } = useTheme()
  const t = useT()
  const status = COMPANY_STATUSES.find((code) => code === user.companyStatus)
  return (
    <ProfileCard title={t('account.companyInfo')} action={<Chip tone="neutral" label={t('account.readOnlyNotice')} />}>
      <AppText color={colors.text3}>{t('account.companyManaged')}</AppText>
      <InfoRow label={t('account.companyName')} value={user.companyName} />
      <InfoRow label={t('account.companyCode')} value={user.companyCode} />
      <InfoRow label={t('account.taxCode')} value={user.companyTaxCode} />
      <InfoRow label={t('account.billingEmail')} value={user.companyBillingEmail} />
      <InfoRow label={t('account.companyStatus')} value={status === undefined ? undefined : t(`account.companyStatusLabel.${status}`)} />
      {user.depot === undefined ? null : <InfoRow label={t('account.depot')} value={user.depot} />}
    </ProfileCard>
  )
}
