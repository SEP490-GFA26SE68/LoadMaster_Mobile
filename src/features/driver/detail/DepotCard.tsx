import { MapPin, Navigation, Warehouse } from 'lucide-react-native'
import { Linking, StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { DriverTripDetail } from '../driver-model'

export function DepotCard({ detail }: { readonly detail: DriverTripDetail }) {
  const { colors, badgeTones } = useTheme()
  const t = useT()

  const handleNavToDepot = () => {
    const target = detail.depot.address || (detail.depot.lat && detail.depot.lng ? `${detail.depot.lat},${detail.depot.lng}` : '')
    if (target) {
      void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`)
    }
  }

  return (
    <Card style={[styles.accentCard, { borderLeftColor: badgeTones.cyan.fg }]}>
      <View style={styles.sectionHeadBetween}>
        <View style={styles.sectionHeadLeft}>
          <View style={[styles.iconBadge, { backgroundColor: badgeTones.cyan.bg }]}>
            <Warehouse size={18} color={badgeTones.cyan.fg} />
          </View>
          <AppText variant="heading">{t('driver.detail.depotInfo')}</AppText>
        </View>
        {detail.depot.address || (detail.depot.lat && detail.depot.lng) ? (
          <Button icon={Navigation} variant="secondary" style={styles.compactBtn} onPress={handleNavToDepot}>
            {t('driver.detail.navToDepot')}
          </Button>
        ) : null}
      </View>
      <AppText variant="label" color={badgeTones.cyan.fg} style={styles.depotName}>
        {detail.depot.name}
      </AppText>
      {detail.depot.address ? (
        <View style={styles.metaRow}>
          <MapPin size={16} color={badgeTones.cyan.fg} />
          <AppText color={colors.text2} style={styles.flexShrink}>
            {detail.depot.address}
          </AppText>
        </View>
      ) : null}
    </Card>
  )
}

const styles = StyleSheet.create({
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[2],
  },
  sectionHeadBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[2],
    marginBottom: space[2],
  },
  sectionHeadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    minWidth: 0,
    gap: space[2],
  },
  depotName: {
    fontSize: 16,
    marginBottom: space[1],
  },
  flexShrink: {
    flexShrink: 1,
  },
  compactBtn: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
  },
  accentCard: {
    borderLeftWidth: 4,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
})
