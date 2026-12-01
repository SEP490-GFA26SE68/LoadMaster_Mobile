import { Navigation, Phone, User as UserIcon } from 'lucide-react-native'
import { Linking, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { useFormat, useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'

/** Người nhận ở điểm: gọi điện, mở chỉ đường. */
export function StopRecipient({ stop }: { readonly stop: DriverTripDetailStop }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()

  const handleCall = () => {
    if (stop.contactPhone) {
      void Linking.openURL(`tel:${stop.contactPhone}`)
    }
  }

  const handleNavigate = () => {
    const destination = stop.address || (stop.lat && stop.lng ? `${stop.lat},${stop.lng}` : '')
    if (destination) {
      void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`)
    }
  }

  return (
    <View style={styles.recipientSection}>
      <View style={styles.recipientHeaderRow}>
        <UserIcon size={15} color={badgeTones.azure.fg} />
        <AppText variant="meta" color={badgeTones.azure.fg}>
          {t('driver.detail.customerInfo')}
        </AppText>
      </View>
      <View style={[styles.recipientCard, { borderColor: badgeTones.azure.border, backgroundColor: badgeTones.azure.bg }]}>
        <View style={styles.recipientInfo}>
          <AppText variant="label" color={colors.text}>
            {stop.contactName ?? t('driver.detail.contact')}
          </AppText>
          {stop.contactPhone ? (
            <AppText color={badgeTones.azure.fg}>{stop.contactPhone}</AppText>
          ) : null}
        </View>
        <View style={styles.stopActionButtons}>
          {stop.address || (stop.lat && stop.lng) ? (
            <Button icon={Navigation} variant="secondary" style={styles.compactBtn} onPress={handleNavigate}>
              {t('driver.detail.navigate')}
            </Button>
          ) : null}
          {stop.contactPhone ? (
            <Button icon={Phone} variant="secondary" style={styles.compactBtn} onPress={handleCall}>
              {t('driver.detail.call')}
            </Button>
          ) : null}
        </View>
      </View>
    </View>
  )
}

/** Giờ đến dự kiến và hạn giao của điểm. */
export function StopTimes({ stop }: { readonly stop: DriverTripDetailStop }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const format = useFormat()
  if (!stop.plannedArrival && !stop.deadline) return null

  return (
    <View style={styles.timingRow}>
      {stop.plannedArrival ? (
        <View style={[styles.timingItem, styles.timingTileCyan]}>
          <AppText variant="meta" color={badgeTones.cyan.fg}>
            {t('driver.detail.plannedArrival')}
          </AppText>
          <AppText variant="label" color={colors.text}>
            {format.time(stop.plannedArrival)} {format.date(stop.plannedArrival)}
          </AppText>
        </View>
      ) : null}
      {stop.deadline ? (
        <View style={[styles.timingItem, styles.timingTileWarning]}>
          <AppText variant="meta" color={badgeTones.warning.fg}>
            {t('driver.detail.deadline')}
          </AppText>
          <AppText variant="label" color={colors.text}>
            {format.time(stop.deadline)} {format.date(stop.deadline)}
          </AppText>
        </View>
      ) : null}
    </View>
  )
}

const useStyles = createStyles(({ colors, badgeTones }) => ({
  recipientSection: {
    gap: space[1],
  },
  recipientHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    marginBottom: 2,
  },
  recipientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[2],
    backgroundColor: colors.surface,
    padding: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  recipientInfo: {
    flex: 1,
    minWidth: 140,
    gap: 2,
  },
  timingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
    paddingTop: space[2],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  timingItem: {
    flex: 1,
    minWidth: 130,
    gap: 2,
  },
  stopActionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[2],
  },
  compactBtn: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
  },
  timingTileCyan: {
    padding: space[2],
    borderRadius: radius.md,
    backgroundColor: badgeTones.cyan.bg,
    borderWidth: 1,
    borderColor: badgeTones.cyan.border,
  },
  timingTileWarning: {
    padding: space[2],
    borderRadius: radius.md,
    backgroundColor: badgeTones.warning.bg,
    borderWidth: 1,
    borderColor: badgeTones.warning.border,
  },
}))
