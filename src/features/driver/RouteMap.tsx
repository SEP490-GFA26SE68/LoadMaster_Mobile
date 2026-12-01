import { useMemo, useRef, useState } from 'react'
import { Maximize2 } from 'lucide-react-native'
import { Modal, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppText } from '@/components/AppText'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

import { goongMapTilesKey } from './map-style'
import { RouteSketch } from './RouteSketch'
import { routeMapHtml, routeMapPayload, type RouteMapView } from './route-map-html'
import { NavFooter, NavHud, type RouteMapHud } from './RouteMapHud'
import { HEIGHT, RouteMapSurface, type SurfaceHandle } from './RouteMapSurface'

const NAV_PITCH = 50

/**
 * Bản đồ tuyến trong app (như `RouteMap` của web): MapLibre + nền Goong tiles. Không khoá thì nền trống, vẫn vẽ tuyến.
 * WebView có trong Expo Go; MapLibre Native thì không. WebGL lỗi thì sơ đồ SVG.
 * Nút Maximize2 trên khung (và trên sơ đồ SVG) mở modal bản đồ lớn — mọi chỗ dùng `RouteMap` đều có.
 * `followVehicle`: camera bám xe, heading-up; kéo map thì hiện “Về giữa”.
 * HUD / tốc độ nằm ngoài WebView. Android: chỉ một WebView lúc một thời điểm (thu nhỏ XOR modal) — hai lớp phần cứng kẹt sau Đóng.
 */
export function RouteMap({
  label,
  depot,
  stops,
  path,
  vehicle,
  followVehicle = false,
  hud,
}: RouteMapView & { readonly label: string; readonly followVehicle?: boolean; readonly hud?: RouteMapHud }) {
  const styles = useStyles()
  const t = useT()
  const insets = useSafeAreaInsets()
  const previewRef = useRef<SurfaceHandle>(null)
  const expandedRef = useRef<SurfaceHandle>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [detached, setDetached] = useState(false)
  const staticKey = JSON.stringify({ depot, stops, path, follow: followVehicle })
  const html = useMemo(() => {
    const data = JSON.parse(staticKey) as Pick<RouteMapView, 'depot' | 'stops' | 'path'> & { follow: boolean }
    return routeMapHtml(routeMapPayload(data, goongMapTilesKey(), { follow: data.follow }))
  }, [staticKey])
  const navHtml = useMemo(() => {
    const data = JSON.parse(staticKey) as Pick<RouteMapView, 'depot' | 'stops' | 'path'> & { follow: boolean }
    return routeMapHtml(routeMapPayload(data, goongMapTilesKey(), { follow: data.follow, pitch: data.follow ? NAV_PITCH : undefined, navigation: true }))
  }, [staticKey])

  const closeExpanded = () => setExpanded(false)
  const recenter = () => {
    if (expanded) expandedRef.current?.recenter()
    else previewRef.current?.recenter()
    setDetached(false)
  }

  if (stops.length === 0 && depot === undefined) return null

  const sketch = <RouteSketch depot={depot} stops={stops} path={path} vehicle={vehicle} />
  const preview = unavailable ? (
    <View accessible accessibilityLabel={label} accessibilityRole="image" style={styles.frame}>
      {sketch}
    </View>
  ) : (
    <RouteMapSurface
      ref={previewRef}
      label={label}
      html={html}
      vehicle={vehicle}
      onUnavailable={() => setUnavailable(true)}
      onUnfollowed={() => setDetached(true)}
    />
  )

  const chrome = followVehicle || hud !== undefined

  return (
    <>
      <View>
        {expanded || !hud ? null : <NavHud hud={hud} />}
        <View style={styles.wrap}>
          {expanded ? <View style={styles.frame} /> : preview}
          {expanded ? null : (
            <View style={styles.expand} collapsable={false} pointerEvents="box-none">
              <IconButton icon={Maximize2} label={t('driver.guidance.expand')} onPress={() => setExpanded(true)} />
            </View>
          )}
        </View>
        {expanded || !chrome ? null : <NavFooter hud={hud} detached={followVehicle && detached} onRecenter={recenter} />}
      </View>

      {expanded ? (
        <Modal visible animationType="fade" onRequestClose={closeExpanded} statusBarTranslucent navigationBarTranslucent>
          <View
            style={[styles.modal, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
            accessibilityViewIsModal
          >
            <View style={styles.modalHead}>
              <AppText variant="title" accessibilityRole="header" style={styles.modalTitle}>
                {t('driver.guidance.expandTitle')}
              </AppText>
            </View>
            {hud ? <NavHud hud={hud} /> : null}
            <View style={styles.modalMap}>
              {unavailable ? (
                <View
                  accessible
                  accessibilityLabel={t('driver.guidance.expandMap', { label })}
                  accessibilityRole="image"
                  style={styles.fillFrame}
                >
                  {sketch}
                </View>
              ) : (
                <RouteMapSurface
                  ref={expandedRef}
                  label={t('driver.guidance.expandMap', { label })}
                  html={navHtml}
                  fill
                  vehicle={vehicle}
                  onUnavailable={() => setUnavailable(true)}
                  onUnfollowed={() => setDetached(true)}
                />
              )}
            </View>
            {chrome ? <NavFooter hud={hud} detached={followVehicle && detached} onRecenter={recenter} /> : null}
            <View style={styles.modalFooter}>
              <Button variant="secondary" onPress={closeExpanded}>
                {t('common.close')}
              </Button>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  )
}

const useStyles = createStyles(({ colors }) => ({
  wrap: { position: 'relative' },
  frame: { height: HEIGHT, overflow: 'hidden', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.lineSoft },
  fillFrame: { flex: 1, overflow: 'hidden', backgroundColor: colors.lineSoft },
  expand: { position: 'absolute', top: space[2], right: space[2], zIndex: 2, elevation: 8 },
  modal: { flex: 1, backgroundColor: colors.bg },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  modalTitle: { flex: 1 },
  modalMap: { flex: 1, overflow: 'hidden', backgroundColor: colors.lineSoft },
  modalFooter: {
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    backgroundColor: colors.surface,
  },
}))
