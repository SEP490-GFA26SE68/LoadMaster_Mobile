import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { WebView } from 'react-native-webview'

import { AppText } from '@/components/AppText'
import { useT } from '@/lib/i18n'
import { colors, space } from '@/theme/tokens'

import { commandScript, FALLBACK_TIMEOUT_MS, parseEmbedEvent, type EmbedCommand, type Warehouse3DFailure } from './embed-bridge'
import { embedHtml } from './embed-html'

/** Cao mặc định của khung, đủ thấy cả thùng trên điện thoại dọc. */
export const DEFAULT_HEIGHT = 300

type Props = {
  command: EmbedCommand
  onSelect?: (id: string | null) => void
  /** Gọi đúng một lần khi khung không dùng được nữa; nơi gọi chuyển sang sơ đồ 2D. */
  onUnavailable: (reason: Warehouse3DFailure) => void
  height?: number
}

/**
 * Khung 3D kho: WebView chạy bản nhúng `PositionViewer` của web. Gửi lệnh khi trang báo `ready` và mỗi khi nội dung lệnh đổi (cùng nội dung,
 * object mới thì không gửi). Chưa có khung hình đầu sau `FALLBACK_TIMEOUT_MS`, trang báo không vẽ được, hay WebView không tải / chết thì
 * báo `onUnavailable` một lần. Trên web (Expo web) không có WebView: báo `webgl` ngay.
 */
export function Warehouse3D({ command, onSelect, onUnavailable, height = DEFAULT_HEIGHT }: Props) {
  const t = useT()
  const webRef = useRef<WebView>(null)
  const script = useMemo(() => commandScript(command), [command])
  const scriptRef = useRef(script)
  const sentRef = useRef<string | null>(null)
  const readyRef = useRef(false)
  const failedRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const callbacks = useRef({ onSelect, onUnavailable })
  const [shown, setShown] = useState(false)

  useEffect(() => {
    callbacks.current = { onSelect, onUnavailable }
  }, [onSelect, onUnavailable])

  const stopWaiting = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  const fail = useCallback(
    (reason: Warehouse3DFailure) => {
      if (failedRef.current) return
      failedRef.current = true
      stopWaiting()
      callbacks.current.onUnavailable(reason)
    },
    [stopWaiting],
  )

  const send = useCallback((next: string) => {
    sentRef.current = next
    webRef.current?.injectJavaScript(next)
  }, [])

  useEffect(() => {
    scriptRef.current = script
    if (readyRef.current && sentRef.current !== script) send(script)
  }, [script, send])

  useEffect(() => {
    if (Platform.OS === 'web') {
      fail('webgl')
      return
    }
    timerRef.current = setTimeout(() => fail('timeout'), FALLBACK_TIMEOUT_MS)
    return stopWaiting
  }, [fail, stopWaiting])

  const handleMessage = (data: string) => {
    const event = parseEmbedEvent(data)
    if (event === null || failedRef.current) return
    switch (event.kind) {
      case 'ready':
        readyRef.current = true
        send(scriptRef.current)
        return
      case 'shown':
        stopWaiting()
        setShown(true)
        return
      case 'select':
        callbacks.current.onSelect?.(event.id)
        return
      case 'unavailable':
        fail(event.reason)
    }
  }

  if (Platform.OS === 'web') return null

  return (
    <View style={[styles.frame, { height }]}>
      <WebView
        ref={webRef}
        testID="warehouse-3d"
        source={{ html: embedHtml(), baseUrl: 'https://localhost/' }}
        originWhitelist={['*']}
        style={styles.web}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        androidLayerType="hardware"
        onMessage={(event) => handleMessage(event.nativeEvent.data)}
        onError={() => fail('load')}
        onHttpError={() => fail('load')}
        onRenderProcessGone={() => fail('error')}
        onContentProcessDidTerminate={() => fail('error')}
      />
      {shown ? null : (
        <View style={styles.opening} pointerEvents="none">
          <AppText color={colors.skyText2}>{t('warehouse3d.opening')}</AppText>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { width: '100%', overflow: 'hidden', backgroundColor: colors.canvas },
  web: { flex: 1, backgroundColor: colors.canvas },
  opening: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: space[4] },
})
