import { Navigation } from 'lucide-react-native'
import { Linking, StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { CompanyWarehouse, WarehouseLocation } from './company-warehouses-model'
import { WarehouseStaffList } from './WarehouseStaffList'

function openDirections({ lat, lng }: WarehouseLocation) {
  void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`)
}

/** Một kho: mặc định và trạng thái, địa chỉ, chỉ đường (khi có toạ độ), người được gán. */
export function WarehouseCard({ warehouse }: { readonly warehouse: CompanyWarehouse }) {
  const { colors } = useTheme()
  const t = useT()
  const { id, name, address, location, isDefault, isActive } = warehouse

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {name}
      </AppText>
      <View style={styles.chips}>
        {isDefault ? <Chip tone="cyan" label={t('companyWarehouses.default')} /> : null}
        <Chip tone={isActive ? 'success' : 'neutral'} label={t(isActive ? 'companyWarehouses.active' : 'companyWarehouses.inactive')} />
      </View>
      {address === '' ? null : <AppText>{address}</AppText>}
      {location === null ? (
        <AppText color={colors.text2}>{t('companyWarehouses.noLocation')}</AppText>
      ) : (
        <Button
          variant="secondary"
          icon={Navigation}
          accessibilityLabel={t('companyWarehouses.directionsTo', { name })}
          accessibilityHint={t('companyWarehouses.directionsHint')}
          onPress={() => openDirections(location)}>
          {t('companyWarehouses.directions')}
        </Button>
      )}
      <WarehouseStaffList warehouseId={id} warehouseName={name} />
    </Card>
  )
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
})
