import { View } from 'react-native'

import { AppText } from '@/components/AppText'
import { Card } from '@/components/Card'
import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'
import { radius } from '@/theme/tokens'

import { DriverNavigation } from '../DriverNavigation'
import type { DriverTripDetail } from '../driver-model'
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
  const t = useT()
  return (
    <AppText variant="heading" accessibilityRole="header">
      {t('driver.detail.routeMap')}
    </AppText>
  )
}

/**
 * Bản đồ tuyến của chuyến: một thẻ thường, tiêu đề và bản đồ — quãng đường, thời gian dự kiến nằm ở phần đầu trên dải trời. Chuyến đang vận
 * chuyển thì thêm công tắc GPS và chỉ đường tới điểm đang giao.
 */
export function TripRouteMapSection({ detail }: { readonly detail: DriverTripDetail }) {
  const styles = useStyles()
  const t = useT()
  if (detail.status === 'IN_TRANSIT') return <LiveTripRouteMap detail={detail} />

  const { stops, depot } = mapPointsOf(detail)
  if (stops.length === 0 && depot === undefined) return null

  return (
    <Card>
      <MapHead />
      <View style={styles.map}>
        <RouteMap label={t('driver.detail.routeMap')} depot={depot} stops={stops} path={detail.path} />
      </View>
    </Card>
  )
}

function LiveTripRouteMap({ detail }: { readonly detail: DriverTripDetail }) {
  const styles = useStyles()
  const t = useT()
  const capabilities = useDriverCapabilities()
  const gps = useDeviceLocation(detail.id)
  const live = useTripScreenQuery(detail.id)
  const stop = live.data?.kind === 'stop' ? live.data.screen : undefined
  useStartGpsWhenDelivering(true, capabilities.gps, gps)

  const { stops, depot } = mapPointsOf(detail)

  return (
    <Card>
      <MapHead />
      {capabilities.gps ? (
        <GpsToggle localOnly={capabilities.gpsLocalOnly} enabled={gps.enabled} state={gps.state} background={gps.background} toggle={gps.toggle} />
      ) : null}
      {stop ? (
        <DriverNavigation screen={stop} vehicle={gps.enabled ? gps.latest ?? undefined : undefined} />
      ) : (
        <View style={styles.map}>
          <RouteMap label={t('driver.detail.routeMap')} depot={depot} stops={stops} path={detail.path} />
        </View>
      )}
    </Card>
  )
}

const useStyles = createStyles(() => ({
  map: { height: 220, borderRadius: radius.md, overflow: 'hidden' },
}))
