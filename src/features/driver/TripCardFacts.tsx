import { type LucideIcon } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useTheme } from '@/theme/theme'
import { radius, space, type BadgeTone } from '@/theme/tokens'

export function LeftFact({
  icon: Icon,
  iconColor,
  label,
  value,
  valueColor,
}: {
  readonly icon: LucideIcon
  readonly iconColor: string
  readonly label: string
  readonly value: string
  readonly valueColor?: string
}) {
  const { colors } = useTheme()
  return (
    <View style={styles.leftFactRow}>
      <Icon size={15} color={iconColor} strokeWidth={1.75} style={styles.factIcon} />
      <View style={styles.leftFactText}>
        <AppText color={colors.text3} variant="meta">
          {label}:{' '}
        </AppText>
        <AppText variant="label" color={valueColor ?? colors.text} style={styles.tabularValue}>
          {value}
        </AppText>
      </View>
    </View>
  )
}

export function RightMetric({
  icon: Icon,
  tone,
  compact,
  label,
  value,
}: {
  readonly icon: LucideIcon
  readonly tone: BadgeTone
  readonly compact: boolean
  readonly label: string
  readonly value: string
}) {
  const { colors, badgeTones } = useTheme()
  const paletteTone = badgeTones[tone]
  if (compact) {
    return (
      <View style={[styles.metricCompactBox, { backgroundColor: paletteTone.bg, borderColor: paletteTone.border }]}>
        <View style={styles.metricCompactHead}>
          <Icon size={13} color={paletteTone.fg} strokeWidth={1.75} style={styles.factIcon} />
          <AppText variant="meta" color={colors.text2} numberOfLines={1} style={styles.metricCompactLabel}>
            {label}
          </AppText>
        </View>
        <AppText variant="meta" color={paletteTone.fg} numberOfLines={1} style={styles.metricValue}>
          {value}
        </AppText>
      </View>
    )
  }
  return (
    <View style={[styles.metricRow, { backgroundColor: paletteTone.bg, borderColor: paletteTone.border }]}>
      <Icon size={14} color={paletteTone.fg} strokeWidth={1.75} style={styles.factIcon} />
      <AppText variant="meta" color={colors.text2} numberOfLines={1} style={styles.metricLabel}>
        {label}:
      </AppText>
      <AppText variant="meta" color={paletteTone.fg} style={styles.metricValue}>
        {value}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  leftFactRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[2],
  },
  factIcon: {
    marginTop: 3,
    flexShrink: 0,
  },
  leftFactText: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[2],
    paddingHorizontal: space[2],
    paddingVertical: 5,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  metricCompactBox: {
    gap: 1,
    paddingHorizontal: space[2],
    paddingVertical: 5,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  metricCompactHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
  },
  metricCompactLabel: {
    flex: 1,
    minWidth: 0,
  },
  metricLabel: {
    flexShrink: 1,
  },
  metricValue: {
    fontWeight: '700',
    flexShrink: 0,
    fontVariant: ['tabular-nums'],
  },
  tabularValue: {
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
})
