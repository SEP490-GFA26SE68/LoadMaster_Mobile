import { MapPin, Navigation } from 'lucide-react-native'
import { Linking, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripDetail } from '../driver-model'

/** Kho xuất phát: tên, địa chỉ (icon nhỏ, không ô màu) và nút phụ chỉ đường tới kho khi có địa chỉ hoặc toạ độ. */
export function DepotCard({ detail }: { readonly detail: DriverTripDetail }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const t = useT()
  const { depot } = detail
  const target = depot.address || (depot.lat && depot.lng ? `${depot.lat},${depot.lng}` : '')

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {t('driver.detail.depotInfo')}
      </AppText>
      <View style={styles.info}>
        <AppText variant="label">{depot.name}</AppText>
        {depot.address ? (
          <View style={styles.line}>
            <MapPin size={18} color={colors.text3} strokeWidth={1.5} style={styles.icon} />
            <AppText color={colors.text2} style={styles.flex}>
              {depot.address}
            </AppText>
          </View>
        ) : null}
      </View>
      {target ? (
        <Button
          icon={Navigation}
          variant="secondary"
          onPress={() => void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`)}>
          {t('driver.detail.navToDepot')}
        </Button>
      ) : null}
    </Card>
  )
}

const useStyles = createStyles(() => ({
  info: { gap: space[1] },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  icon: { marginTop: 3, flexShrink: 0 },
  flex: { flex: 1 },
}))
