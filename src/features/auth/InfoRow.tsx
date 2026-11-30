import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import { colors, space } from '@/theme/tokens'

/** Dòng nhãn – giá trị của thẻ thông tin. Giá trị chưa có ghi "--"; `readOnly` thêm chip "Chỉ xem" dưới giá trị. */
export function InfoRow({ label, value, readOnly = false }: { readonly label: string; readonly value: string | undefined; readonly readOnly?: boolean }) {
  const t = useT()
  return (
    <View style={styles.row}>
      <AppText color={colors.text2}>{label}</AppText>
      <View style={styles.value}>
        <AppText variant="label" style={styles.text}>
          {value === undefined || value === '' ? '--' : value}
        </AppText>
        {readOnly ? <Chip tone="neutral" label={t('account.readOnlyNotice')} /> : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[4],
    paddingTop: space[3],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  value: { flexShrink: 1, alignItems: 'flex-end', gap: space[1] },
  text: { textAlign: 'right' },
})
