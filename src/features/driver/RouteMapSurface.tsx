import { createElement, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Platform, View } from 'react-native'
import { WebView } from 'react-native-webview'

import { createStyles } from '@/theme/theme'
import { radius } from '@/theme/tokens'

import { type RouteMapView } from './route-map-html'

/** Phần của khung iframe (bản web) mà bản đồ dùng: đặt `src` là Blob URL và gọi hàm đặt vị trí xe trong khung. */
type WebMapFrame = {
  setAttribute(name: 'src', value: string): void
  readonly contentWindow?: {
    __lmVehicle?: (lng: number | null, lat?: number, heading?: number) => void
    __lmFollow?: () => void
  } | null
}

export const HEIGHT = 220

export type SurfaceHandle = { readonly recenter: () => void }

type SurfaceProps = {
  readonly label: string
  readonly html: string
  readonly fill?: boolean
  readonly vehicle?: RouteMapView['vehicle']
  readonly onUnavailable: () => void
  readonly onUnfollowed?: () => void
}

/**
 * Một lớp MapLibre (WebView / iframe) hoặc sơ đồ SVG. Tách khỏi nút phóng lớn để modal dựng bản đồ thứ hai, không đụng WebView bản
 * thu nhỏ — và overlay nút không nằm trong `overflow: hidden` của khung (Android WebView hay đè sibling bên trong cùng khung).
 */
export const RouteMapSurface = forwardRef<SurfaceHandle, SurfaceProps>(function RouteMapSurface(
  { label, html, fill = false, onUnavailable, onUnfollowed, vehicle },
  ref,
) {
  const styles = useStyles()
  const webRef = useRef<WebView>(null)
  // Khung iframe của bản web, nhận qua ref callback (giữ trong state để hiệu ứng chạy lại khi khung gắn vào)
  const [frame, setFrame] = useState<WebMapFrame | null>(null)
  const vehicleJs = vehicle
    ? `window.__lmVehicle && window.__lmVehicle(${vehicle.lng},${vehicle.lat},${vehicle.heading ?? 'null'}); true;`
    : 'window.__lmVehicle && window.__lmVehicle(null); true;'
  const frameStyle = fill ? styles.fillFrame : styles.frame

  useImperativeHandle(
    ref,
    () => ({
      recenter: () => {
        if (Platform.OS === 'web') {
          frame?.contentWindow?.__lmFollow?.()
          return
        }
        webRef.current?.injectJavaScript?.('window.__lmFollow && window.__lmFollow(); true;')
      },
    }),
    [frame],
  )

  useEffect(() => {
    if (frame === null || typeof URL === 'undefined' || typeof Blob === 'undefined') return
    // Blob URL inherits the app's origin (unlike iframe srcDoc whose origin is "null"),
    // so MapLibre's Actor origin check accepts messages between main thread and Web Worker.
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html; charset=utf-8' }))
    frame.setAttribute('src', url)
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [frame, html])

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (vehicle) frame?.contentWindow?.__lmVehicle?.(vehicle.lng, vehicle.lat, vehicle.heading)
      else frame?.contentWindow?.__lmVehicle?.(null)
      return
    }
    webRef.current?.injectJavaScript?.(vehicleJs)
  }, [frame, vehicle, vehicleJs])

  useEffect(() => {
    if (Platform.OS !== 'web') return
    const onMessage = (event: MessageEvent) => {
      if (event.data === 'unfollowed') onUnfollowed?.()
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onUnfollowed])

  const onFrameMessage = (data: string) => {
    if (data === 'ready') webRef.current?.injectJavaScript?.(vehicleJs)
    if (data === 'unfollowed') onUnfollowed?.()
  }

  if (Platform.OS === 'web') {
    return (
      <View accessible accessibilityLabel={label} accessibilityRole="image" style={frameStyle}>
        {createElement('iframe', {
          ref: setFrame,
          style: { width: '100%', height: '100%', border: 'none', backgroundColor: 'transparent' },
          title: label,
        })}
      </View>
    )
  }

  return (
    <View accessible accessibilityLabel={label} accessibilityRole="image" style={frameStyle}>
      <WebView
        ref={webRef}
        testID={fill ? 'route-map-nav' : 'route-map'}
        source={{ html, baseUrl: 'https://tiles.goong.io/' }}
        originWhitelist={['*']}
        style={styles.web}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        androidLayerType="hardware"
        onError={onUnavailable}
        onHttpError={onUnavailable}
        onMessage={(event) => onFrameMessage(event.nativeEvent.data)}
      />
    </View>
  )
})

const useStyles = createStyles(({ colors }) => ({
  frame: { height: HEIGHT, overflow: 'hidden', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.lineSoft },
  fillFrame: { flex: 1, overflow: 'hidden', backgroundColor: colors.lineSoft },
  web: { flex: 1, backgroundColor: 'transparent' },
}))
