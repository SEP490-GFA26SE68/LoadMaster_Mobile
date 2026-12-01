import { Clock } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { TripStatusChip, TripSubStatusTag } from '@/components/TripStatus'
import { useFormat, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { radius, shadow, space, type BadgeTone } from '@/theme/tokens'
import type { TripSubStatus } from '@/types/trip'

import type { DriverTripDetail } from '../driver-model'

function heroAccentOf(detail: DriverTripDetail): BadgeTone {
  if (detail.status === 'IN_TRANSIT') return 'azure'
  if (detail.status === 'DELIVERED') return 'success'
  if (detail.status === 'LOADING') return detail.loadingCompleted ? 'cyan' : 'warning'
  return 'cyan'
}

export function TripDetailHeroCard({ detail }: { readonly detail: DriverTripDetail }) {
  const { badgeTones } = useTheme()
  const t = useT()
  const format = useFormat()
  const accent = badgeTones[heroAccentOf(detail)]

  const sub: TripSubStatus | null =
    detail.status === 'LOADING'
      ? detail.loadingCompleted
        ? { kind: 'loaded' }
        : { kind: 'loading', recorded: 0, total: detail.totalPackages }
      : null

  return (
    <Card style={[styles.heroCard, styles.accentCard, { borderLeftColor: accent.fg }]}>
      <View style={styles.heroHeader}>
        <AppText variant="heading" style={styles.codeText}>
          {detail.code}
        </AppText>
        <View style={styles.chipsRow}>
          <TripStatusChip status={detail.status} />
          {sub ? <TripSubStatusTag sub={sub} /> : null}
        </View>
      </View>
      {detail.departureTime ? (
        <View style={[styles.heroMetaPill, { backgroundColor: accent.bg, borderColor: accent.border }]}>
          <Clock size={16} color={accent.fg} style={styles.noShrink} />
          <AppText variant="meta" color={accent.fg} style={styles.flexShrink}>
            {t('driver.detail.plannedArrival')}: {format.time(detail.departureTime)} {format.date(detail.departureTime)}
          </AppText>
        </View>
      ) : null}
    </Card>
  )
}

const styles = StyleSheet.create({
  heroCard: {
    gap: space[2],
    borderRadius: radius.xl,
    ...shadow.card,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space[2],
  },
  codeText: {
    fontVariant: ['tabular-nums'],
  },
  noShrink: {
    flexShrink: 0,
  },
  flexShrink: {
    flexShrink: 1,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    maxWidth: '100%',
    gap: space[2],
  },
  accentCard: {
    borderLeftWidth: 4,
  },
  heroMetaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.pill,
    borderWidth: 1,
  },
})
