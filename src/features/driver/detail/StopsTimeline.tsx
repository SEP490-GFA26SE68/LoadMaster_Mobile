import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { useT } from '@/lib/i18n'
import { space } from '@/theme/tokens'

import type { DriverTripDetailStop } from '../driver-model'
import { StopDetailCard } from './StopDetailCard'

export function StopsTimelineSection({ stops }: { readonly stops: readonly DriverTripDetailStop[] }) {
  const t = useT()

  return (
    <View style={styles.timelineContainer}>
      <AppText variant="heading" style={styles.timelineTitle}>
        {t('driver.detail.stopsTimeline')}
      </AppText>
      {stops.map((stop) => (
        <StopDetailCard key={stop.id} stop={stop} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  timelineContainer: {
    gap: space[3],
  },
  timelineTitle: {
    fontSize: 18,
    marginTop: space[2],
  },
})
