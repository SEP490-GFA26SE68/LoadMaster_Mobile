import { CircleUser } from 'lucide-react-native'
import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Banner } from '@/components/Banner'
import { Button } from '@/components/Button'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { WarehouseStaff } from './company-warehouses-model'
import { useWarehouseStaff } from './useCompanyWarehousesQueries'

/** Người được gán ở một kho. Đọc lỗi thì nói ngay tại thẻ của kho đó kèm nút thử lại, các kho khác vẫn đọc được. */
export function WarehouseStaffList({ warehouseId, warehouseName }: { readonly warehouseId: string; readonly warehouseName: string }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const { data, isError, error, refetch } = useWarehouseStaff(warehouseId)

  return (
    <View style={styles.section}>
      <AppText variant="label">{t('companyWarehouses.staff.title')}</AppText>
      {data === undefined && !isError ? <AppText color={colors.text2}>{t('companyWarehouses.staff.loading')}</AppText> : null}
      {isError ? (
        <>
          <Banner tone="danger">{dataErrorMessage(error, t)}</Banner>
          <Button variant="secondary" accessibilityLabel={t('companyWarehouses.staff.retry', { name: warehouseName })} onPress={() => void refetch()}>
            {t('common.retry')}
          </Button>
        </>
      ) : null}
      {data?.length === 0 ? <AppText color={colors.text2}>{t('companyWarehouses.staff.empty')}</AppText> : null}
      {data?.map((person) => (
        <StaffRow key={person.id} person={person} />
      ))}
    </View>
  )
}

function StaffRow({ person }: { readonly person: WarehouseStaff }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const note = person.accountActive ? null : t('companyWarehouses.staff.inactive')
  return (
    <View accessible accessibilityLabel={note === null ? person.name : `${person.name}, ${note}`} style={styles.row}>
      <CircleUser color={colors.text3} size={20} strokeWidth={1.5} />
      <View style={styles.person}>
        <AppText>{person.name}</AppText>
        {note === null ? null : (
          <AppText variant="meta" color={colors.warning}>
            {note}
          </AppText>
        )}
      </View>
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  section: { gap: space[2], paddingTop: space[3], borderTopWidth: 1, borderTopColor: colors.lineSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: space[1] },
  person: { flex: 1 },
}))
