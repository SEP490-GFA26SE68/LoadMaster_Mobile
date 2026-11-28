import { act } from '@testing-library/react-native'
import { useState } from 'react'
import { Platform } from 'react-native'

import { renderApp } from '@/test/render'

import { commandScript, FALLBACK_TIMEOUT_MS, type EmbedCommand } from './embed-bridge'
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

test('stops waiting once the first frame is shown', async () => {
  jest.useFakeTimers()
  const onUnavailable = jest.fn()
  const view = await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  expect(view.getByText('Đang mở khung 3D…')).toBeOnTheScreen()
  await send({ kind: 'ready' })
  await send({ kind: 'shown' })
  await act(() => jest.advanceTimersByTimeAsync(FALLBACK_TIMEOUT_MS * 2))

  expect(view.queryByText('Đang mở khung 3D…')).toBeNull()
  expect(onUnavailable).not.toHaveBeenCalled()
})

test('stops the wait when the frame leaves the screen', async () => {
  jest.useFakeTimers()
  const onUnavailable = jest.fn()
  const view = await renderApp(<Warehouse3D command={command} onUnavailable={onUnavailable} />)

  await view.unmount()
  await act(() => jest.advanceTimersByTimeAsync(FALLBACK_TIMEOUT_MS * 2))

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
