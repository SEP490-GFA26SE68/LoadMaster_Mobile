import { MapPin } from 'lucide-react-native'
import { StyleSheet, View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { Chip } from '@/components/Chip'
import { useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { DriverNavigation } from '../DriverNavigation'
import type { DriverTripDetail } from '../driver-model'
import { durationText } from '../duration'
import { GpsToggle } from '../GpsToggle'
import { RouteMap } from '../RouteMap'
import { useDeviceLocation, useStartGpsWhenDelivering } from '../useDeviceLocation'
import { useDriverCapabilities, useTripScreenQuery } from '../useDriverQueries'

/** Điểm giao và kho có toạ độ — phần vẽ được trên bản đồ. */
function mapPointsOf(detail: DriverTripDetail) {
  const stops = detail.stops.flatMap(({ id, number, name, lat, lng }) => (lat === undefined || lng === undefined ? [] : [{ id, number, name, lat, lng }]))
  const { name, lat, lng } = detail.depot
  return { stops, depot: lat === undefined || lng === undefined ? undefined : { name, lat, lng } }
}

function MapHead() {
  const { badgeTones } = useTheme()
  const t = useT()
  return (
    <View style={styles.sectionHead}>
      <View style={[styles.iconBadge, { backgroundColor: badgeTones.success.bg }]}>
        <MapPin size={18} color={badgeTones.success.fg} />
      </View>
      <AppText variant="heading">{t('driver.detail.routeMap')}</AppText>
    </View>
  )
}

export function TripRouteMapSection({ detail }: { readonly detail: DriverTripDetail }) {
  const { badgeTones } = useTheme()
  const t = useT()
  if (detail.status === 'IN_TRANSIT') return <LiveTripRouteMap detail={detail} />


  const { stops, depot } = mapPointsOf(detail)
  if (stops.length === 0 && depot === undefined) return null

  return (
    <Card style={[styles.accentCard, { borderLeftColor: badgeTones.success.fg }]}>
      <MapHead />
      {detail.totalDistanceMeters !== undefined || detail.totalDurationSeconds !== undefined ? (
        <View style={styles.routeMetricsRow}>
          {detail.totalDistanceMeters !== undefined ? (
            <Chip
              tone="cyan"
              label={t('driver.detail.distance', {
                dist: (detail.totalDistanceMeters / 1000).toFixed(1),
              })}
            />
          ) : null}
          {detail.totalDurationSeconds !== undefined ? (
            <Chip
              tone="azure"
              label={t('driver.detail.duration', {
                dur: durationText(detail.totalDurationSeconds, t),
              })}
            />
          ) : null}
        </View>
      ) : null}
      <View style={styles.mapContainer}>
        <RouteMap
          label={t('driver.detail.routeMap')}
          depot={depot}
          stops={stops}
          path={detail.path}
        />
      </View>
    </Card>
  )
}

function LiveTripRouteMap({ detail }: { readonly detail: DriverTripDetail }) {
  const { badgeTones } = useTheme()
  const t = useT()
  const capabilities = useDriverCapabilities()
  const gps = useDeviceLocation(detail.id)
  const live = useTripScreenQuery(detail.id)
  const stop = live.data?.kind === 'stop' ? live.data.screen : undefined
  useStartGpsWhenDelivering(true, capabilities.gps, gps)

  const { stops, depot } = mapPointsOf(detail)

  return (
    <Card style={[styles.accentCard, { borderLeftColor: badgeTones.success.fg }]}>
      <MapHead />
      {capabilities.gps ? (
        <GpsToggle localOnly={capabilities.gpsLocalOnly} enabled={gps.enabled} state={gps.state} background={gps.background} toggle={gps.toggle} />
      ) : null}
      {stop ? (
        <DriverNavigation screen={stop} vehicle={gps.enabled ? gps.latest ?? undefined : undefined} />
      ) : (
        <View style={styles.mapContainer}>
          <RouteMap label={t('driver.detail.routeMap')} depot={depot} stops={stops} path={detail.path} />
        </View>
      )}
    </Card>
  )
}

const styles = StyleSheet.create({
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginBottom: space[2],
  },
  mapContainer: {
    height: 220,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginTop: space[2],
  },
  routeMetricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
    marginBottom: space[2],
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
