import { act } from '@testing-library/react-native'
import { useState } from 'react'
import { Platform } from 'react-native'

import { renderApp } from '@/test/render'

import { commandScript, FALLBACK_TIMEOUT_MS, LOAD_TIMEOUT_MS, OPENING_ID, type EmbedCommand } from './embed-bridge'
import { Warehouse3D } from './Warehouse3D'

type Handler = (event?: unknown) => void

/** WebView giả: giữ props của lần vẽ mới nhất để test gửi sự kiện; `injectJavaScript` ghi lại mọi lệnh; đếm số lần gắn. */
const mockWebView = { inject: jest.fn(), props: {} as Record<string, unknown>, mounted: 0 }

jest.mock('react-native-webview', () => {
  const { createElement, forwardRef, useEffect, useImperativeHandle } = jest.requireActual<typeof import('react')>('react')
  const { View } = jest.requireActual<typeof import('react-native')>('react-native')
  const WebView = forwardRef((props: Record<string, unknown>, ref) => {
    useImperativeHandle(ref, () => ({ injectJavaScript: mockWebView.inject }))
    mockWebView.props = props
    useEffect(() => {
      mockWebView.mounted += 1
    }, [])
    return createElement(View, { testID: props.testID as string })
  })
  return { WebView }
})

const command: EmbedCommand = {
  kind: 'render',
  locale: 'vi',
  mode: 'loading',
  source: { kind: 'server', session: { tripId: 7 } },
  currentId: '12',
  leftOutIds: [],
  selectedId: null,
}

/** Chữ của dòng "đang mở" trong trang, đã giải mã các mã `&#x…;`. */
function openingText(): string {
  const html = (mockWebView.props.source as { html: string }).html
  const match = new RegExp(`<div id="${OPENING_ID}">([^<]*)</div>`).exec(html)
  return (match?.[1] ?? '').replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
}

async function fire(name: string, event?: unknown) {
  await act(async () => (mockWebView.props[name] as Handler)(event))
}

async function send(data: unknown) {
  await fire('onMessage', { nativeEvent: { data: typeof data === 'string' ? data : JSON.stringify(data) } })
}

beforeEach(() => {
  mockWebView.inject.mockClear()
  mockWebView.props = {}
  mockWebView.mounted = 0
})

afterEach(() => {
  jest.useRealTimers()
})

test('sends the command after ready and again when it changes', async () => {
  const onUnavailable = jest.fn()
  let setCommand: (next: EmbedCommand) => void = () => undefined
  function Host() {
    const [current, set] = useState(command)
    setCommand = set
    return <Warehouse3D command={current} onUnavailable={onUnavailable} />
  }
  await renderApp(<Host />)

  expect(mockWebView.inject).not.toHaveBeenCalled()
  await send({ kind: 'ready' })
  expect(mockWebView.inject).toHaveBeenLastCalledWith(commandScript(command))

  const next = { ...command, currentId: '13' }
  await act(async () => setCommand(next))
  expect(mockWebView.inject).toHaveBeenLastCalledWith(commandScript(next))
  expect(mockWebView.inject).toHaveBeenCalledTimes(2)

  // Cùng nội dung, object mới: không gửi lại, không gắn lại WebView
  await act(async () => setCommand({ ...next }))
  expect(mockWebView.inject).toHaveBeenCalledTimes(2)
  expect(mockWebView.mounted).toBe(1)
  expect(onUnavailable).not.toHaveBeenCalled()
})

test('forwards select events', async () => {
  const onSelect = jest.fn()
  await renderApp(<Warehouse3D command={command} onSelect={onSelect} onUnavailable={jest.fn()} />)

  await send({ kind: 'select', id: '12' })
  await send({ kind: 'select', id: null })
  await send('not json')

  expect(onSelect.mock.calls).toEqual([['12'], [null]])
})

test('reports unavailable reasons from the embed', async () => {
  const onUnavailable = jest.fn()
  await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  await send({ kind: 'unavailable', reason: 'context-lost' })
  await send({ kind: 'unavailable', reason: 'scene' })

  expect(onUnavailable.mock.calls).toEqual([['context-lost']])
})

test('falls back after the timeout even after ready', async () => {
  jest.useFakeTimers()
  const onUnavailable = jest.fn()
  await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  await send({ kind: 'ready' })
  await act(() => jest.advanceTimersByTimeAsync(FALLBACK_TIMEOUT_MS - 1))
  expect(onUnavailable).not.toHaveBeenCalled()
  await act(() => jest.advanceTimersByTimeAsync(1))
  expect(onUnavailable.mock.calls).toEqual([['timeout']])
})

test('gives a slow page time to load the bundle, then the usual wait for the first frame', async () => {
  jest.useFakeTimers()
  const onUnavailable = jest.fn()
  await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  // Máy yếu đọc bản nhúng vài MB lâu hơn thời gian chờ khung hình đầu
  await act(() => jest.advanceTimersByTimeAsync(FALLBACK_TIMEOUT_MS + 5_000))
  expect(onUnavailable).not.toHaveBeenCalled()
  await send({ kind: 'ready' })
  await act(() => jest.advanceTimersByTimeAsync(FALLBACK_TIMEOUT_MS - 1))
  expect(onUnavailable).not.toHaveBeenCalled()
  await act(() => jest.advanceTimersByTimeAsync(1))
  expect(onUnavailable.mock.calls).toEqual([['timeout']])
})

test('falls back when the page never reports ready', async () => {
  jest.useFakeTimers()
  const onUnavailable = jest.fn()
  await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  await act(() => jest.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS - 1))
  expect(onUnavailable).not.toHaveBeenCalled()
  await act(() => jest.advanceTimersByTimeAsync(1))
  expect(onUnavailable.mock.calls).toEqual([['timeout']])
})

test('stops waiting once the first frame is shown and removes the opening line from the page', async () => {
  jest.useFakeTimers()
  const onUnavailable = jest.fn()
  await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  // Chữ "đang mở" nằm trong trang, trên khung vẽ của chính trang — không phải lớp native đè lên WebView
  expect(openingText()).toBe('Đang mở khung 3D…')
  await send({ kind: 'ready' })
  await send({ kind: 'shown' })
  await act(() => jest.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS * 2))

  expect(mockWebView.inject).toHaveBeenLastCalledWith(expect.stringContaining(`getElementById('${OPENING_ID}')`))
  expect(onUnavailable).not.toHaveBeenCalled()
})

test('writes the opening line in the chosen language, as plain ASCII', async () => {
  await renderApp(<Warehouse3D command={command} onUnavailable={jest.fn()} />, { locale: 'en' })

  expect(openingText()).toBe('Opening the 3D view…')
  // Cả trang thuần ASCII như bản nhúng: không phụ thuộc cách WebView đọc mã hoá của chuỗi HTML
  const html = (mockWebView.props.source as { html: string }).html
  expect(/[^\x09\x0a\x0d\x20-\x7e]/.test(html)).toBe(false)
})

test('keeps the page where it is: no navigation away from the embedded page', async () => {
  await renderApp(<Warehouse3D command={command} onUnavailable={jest.fn()} />)

  const allow = mockWebView.props.onShouldStartLoadWithRequest as (request: { url: string }) => boolean
  expect(allow({ url: 'https://localhost/' })).toBe(true)
  expect(allow({ url: 'about:blank' })).toBe(true)
  expect(allow({ url: 'https://example.com/' })).toBe(false)
  expect(allow({ url: 'intent://scan#Intent;end' })).toBe(false)
  expect(allow({ url: 'tel:0900000000' })).toBe(false)
})

test('names the frame for screen readers', async () => {
  await renderApp(<Warehouse3D command={command} onUnavailable={jest.fn()} />)

  expect(mockWebView.props.accessibilityLabel).toBe('Khung 3D vị trí kiện trong thùng xe')
})

test('stops the wait when the frame leaves the screen', async () => {
  jest.useFakeTimers()
  const onUnavailable = jest.fn()
  const view = await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  await view.unmount()
  await act(() => jest.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS * 2))

  expect(onUnavailable).not.toHaveBeenCalled()
})

test('falls back when the render process is gone', async () => {
  for (const [handler, reason] of [
    ['onRenderProcessGone', 'error'],
    ['onContentProcessDidTerminate', 'error'],
    ['onError', 'load'],
    ['onHttpError', 'load'],
  ] as const) {
    const onUnavailable = jest.fn()
    const view = await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

    await fire(handler, { nativeEvent: {} })
    await fire(handler, { nativeEvent: {} })

    expect(onUnavailable.mock.calls).toEqual([[reason]])
    await view.unmount()
  }
})

test('reports webgl on the web platform without a WebView', async () => {
  jest.replaceProperty(Platform, 'OS', 'web')
  const onUnavailable = jest.fn()
  await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  expect(mockWebView.mounted).toBe(0)
  expect(onUnavailable.mock.calls).toEqual([['webgl']])
})
