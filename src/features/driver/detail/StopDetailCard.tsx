import { useState } from 'react'
import { ChevronDown, ChevronUp, MapPin } from 'lucide-react-native'
import { Pressable, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { StopDot } from '@/components/StopDot'
import { useT } from '@/lib/i18n'
import { createStyles, useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'
import { StopPackages } from './StopPackages'
import { StopRecipient, StopTimes } from './StopRecipient'

export function StopDetailCard({ stop }: { readonly stop: DriverTripDetailStop }) {
  const { colors, badgeTones } = useTheme()
  const styles = useStyles()
  const t = useT()
  const [stopOpen, setStopOpen] = useState(false)

  const statusTone =
    stop.status === 'COMPLETED' ? 'success' : stop.status === 'ARRIVED' ? 'azure' : 'neutral'
  const borderAccent =
    stop.status === 'COMPLETED'
      ? badgeTones.success.fg
      : stop.status === 'ARRIVED'
        ? badgeTones.azure.fg
        : colors.primary

  const addressDisplay = stop.address || stop.name

  return (
    <Card style={[styles.stopCard, styles.accentCard, { borderLeftColor: borderAccent }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: stopOpen }}
        onPress={() => setStopOpen((prev) => !prev)}
        style={({ pressed }) => [styles.stopAccordionHeader, pressed && styles.accordionHeaderPressed]}>
        <View style={styles.noShrink}>
          <StopDot number={stop.number} />
        </View>
        <View style={styles.stopAddressCol}>
          <AppText variant="label" color={colors.text} numberOfLines={stopOpen ? undefined : 2} style={styles.stopAddressText}>
            {addressDisplay}
          </AppText>
        </View>
        <View style={styles.chevronWrap}>
          {stopOpen ? <ChevronUp size={20} color={borderAccent} /> : <ChevronDown size={20} color={colors.text2} />}
        </View>
      </Pressable>

      {stopOpen ? (
        <View style={styles.stopExpandedBody}>
          <View style={styles.chipsRow}>
            <Chip
              tone={statusTone}
              label={
                stop.status === 'COMPLETED'
                  ? t('driver.detail.stopStatus.COMPLETED')
                  : stop.status === 'ARRIVED'
                    ? t('driver.detail.stopStatus.ARRIVED')
                    : t('driver.detail.stopStatus.PENDING')
              }
            />
            {stop.plannedStatus && stop.plannedStatus !== 'OK' ? (
              <Chip tone={stop.plannedStatus === 'MISSED' ? 'danger' : 'warning'} label={t(`common.deadlineStatuses.${stop.plannedStatus}`)} />
            ) : null}
          </View>

          {stop.name && stop.name !== stop.address ? (
            <View style={styles.addressRow}>
              <MapPin size={16} color={borderAccent} style={styles.metaIcon} />
              <AppText variant="label" color={colors.text2} style={styles.flexShrink}>
                {stop.name}
              </AppText>
            </View>
          ) : null}

          <StopRecipient stop={stop} />
          <StopTimes stop={stop} />
          {stop.packages.length > 0 ? <StopPackages packages={stop.packages} /> : null}
        </View>
      ) : null}
    </Card>
  )
}

const useStyles = createStyles(({ colors }) => ({
  chevronWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  noShrink: {
    flexShrink: 0,
  },
  flexShrink: {
    flexShrink: 1,
  },
  stopCard: {
    gap: space[3],
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[2],
  },
  metaIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  accordionHeaderPressed: {
    opacity: 0.75,
  },
  accentCard: {
    borderLeftWidth: 4,
  },
  stopAccordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
    paddingVertical: space[1],
  },
  stopAddressCol: {
    flex: 1,
    minWidth: 0,
  },
  stopAddressText: {
    flexShrink: 1,
  },
  stopExpandedBody: {
    gap: space[3],
    paddingTop: space[2],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
}))
