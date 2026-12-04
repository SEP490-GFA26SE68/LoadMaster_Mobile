import { useCallback, useEffect, useMemo, useRef } from 'react'
import { Platform, View } from 'react-native'
import { WebView } from 'react-native-webview'

import { useT } from '@/lib/i18n'
import { createStyles } from '@/theme/theme'

import {
  allowsEmbedNavigation,
  commandScript,
  EMBED_BASE_URL,
  FALLBACK_TIMEOUT_MS,
  LOAD_TIMEOUT_MS,
  parseEmbedEvent,
  REMOVE_OPENING_SCRIPT,
  type EmbedCommand,
  type Warehouse3DFailure,
} from './embed-bridge'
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
 * object mới thì không gửi). Chờ hai chặng: trang chưa đọc xong bản nhúng (`ready`) sau `LOAD_TIMEOUT_MS` kể từ lúc gắn, hay chưa có khung
 * hình đầu (`shown`) sau `FALLBACK_TIMEOUT_MS` kể từ `ready` — máy yếu đọc bản nhúng vài MB lâu mà vẫn vẽ được. Hết giờ, trang báo không vẽ
 * được, hay WebView không tải / chết thì báo `onUnavailable` một lần. Dòng "Đang mở khung 3D…" nằm trong trang (`embedHtml`), app gỡ nó khi
 * trang báo `shown`. Trang không đi đâu khác (`allowsEmbedNavigation`). Trên web (Expo web) không có WebView: báo `webgl` ngay.
 */
export function Warehouse3D({ command, onSelect, onUnavailable, height = DEFAULT_HEIGHT }: Props) {
  const styles = useStyles()
  const t = useT()
  const webRef = useRef<WebView>(null)
  const script = useMemo(() => commandScript(command), [command])
  const scriptRef = useRef(script)
  const sentRef = useRef<string | null>(null)
  const readyRef = useRef(false)
  const failedRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const callbacks = useRef({ onSelect, onUnavailable })
  const opening = t('warehouse3d.opening')
  const source = useMemo(() => ({ html: embedHtml(opening), baseUrl: EMBED_BASE_URL }), [opening])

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

  const waitFor = useCallback(
    (ms: number) => {
      stopWaiting()
      timerRef.current = setTimeout(() => fail('timeout'), ms)
    },
    [fail, stopWaiting],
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
    waitFor(LOAD_TIMEOUT_MS)
    return stopWaiting
  }, [fail, stopWaiting, waitFor])

  const handleMessage = (data: string) => {
    const event = parseEmbedEvent(data)
    if (event === null || failedRef.current) return
    switch (event.kind) {
      case 'ready':
        if (!readyRef.current) waitFor(FALLBACK_TIMEOUT_MS)
        readyRef.current = true
        send(scriptRef.current)
        return
      case 'shown':
        stopWaiting()
        webRef.current?.injectJavaScript(REMOVE_OPENING_SCRIPT)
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
        accessibilityLabel={t('warehouse3d.frameLabel')}
        source={source}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={(request) => allowsEmbedNavigation(request.url)}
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
    </View>
  )
}

const useStyles = createStyles(({ colors }) => ({
  frame: { width: '100%', overflow: 'hidden', backgroundColor: colors.canvas },
  web: { flex: 1, backgroundColor: colors.canvas },
}))
