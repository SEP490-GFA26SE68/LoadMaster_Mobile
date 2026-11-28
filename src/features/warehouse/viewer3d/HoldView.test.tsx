import { act, fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'

import { AppText } from '@/components/AppText'
import { setScreenFocused } from '@/test/native-mocks'
import { renderApp } from '@/test/render'
import { TOUCH } from '@/theme/tokens'

import { FALLBACK_TIMEOUT_MS, type EmbedCommand } from './embed-bridge'
import { HoldView } from './HoldView'

/*
 * Công tắc "Khung 3D / Sơ đồ 2D" của bước xếp. WebView là bản giả chung của `src/test/setup.ts` (một `View` giữ props), nên test gửi
 * tin của trang bằng `onMessage`. Lựa chọn nhớ theo chuyến trong bộ nhớ module: mỗi test dùng mã chuyến riêng.
 */

const SKETCH = 'sơ đồ 2D giả'
const sketch = <AppText>{SKETCH}</AppText>

const commandFor = (currentId: string): EmbedCommand => ({
  kind: 'render',
  locale: 'vi',
  mode: 'loading',
  source: { kind: 'server', session: { tripId: 51 } },
  currentId,
  leftOutIds: [],
  selectedId: null,
})

const option = (name: 'Khung 3D' | 'Sơ đồ 2D') => screen.getByRole('radio', { name })

async function pageSays(data: unknown) {
  await fireEvent(screen.getByTestId('warehouse-3d'), 'message', { nativeEvent: { data: JSON.stringify(data) } })
}

test('shows 3D by default and switches to the 2D sketch', async () => {
  await renderApp(<HoldView tripId="TRIP-HV-1" command={commandFor('1')} sketch={sketch} />)

  expect(screen.getByTestId('warehouse-3d')).toBeOnTheScreen()
  expect(screen.queryByText(SKETCH)).toBeNull()
  expect(option('Khung 3D')).toBeSelected()
  expect(option('Khung 3D')).toHaveStyle({ minHeight: TOUCH })
  expect(option('Sơ đồ 2D')).toHaveStyle({ minHeight: TOUCH })

  await fireEvent.press(option('Sơ đồ 2D'))
  expect(screen.getByText(SKETCH)).toBeOnTheScreen()
  expect(screen.queryByTestId('warehouse-3d')).toBeNull()
  expect(option('Sơ đồ 2D')).toBeSelected()
  expect(option('Khung 3D')).not.toBeSelected()

  await fireEvent.press(option('Khung 3D'))
  expect(screen.getByTestId('warehouse-3d')).toBeOnTheScreen()
  expect(screen.queryByText(SKETCH)).toBeNull()
})

test('keeps the choice for the trip across packages', async () => {
  let setCommand: (next: EmbedCommand) => void = () => undefined
  function Host() {
    const [command, set] = useState(commandFor('1'))
    setCommand = set
    return <HoldView tripId="TRIP-HV-2" command={command} sketch={sketch} />
  }
  const view = await renderApp(<Host />)
  await fireEvent.press(option('Sơ đồ 2D'))

  await act(async () => setCommand(commandFor('2')))
  expect(screen.getByText(SKETCH)).toBeOnTheScreen()

  // Mở lại màn của cùng chuyến (cùng lần chạy app): vẫn 2D; chuyến khác mở ở 3D
  await view.unmount()
  await renderApp(<HoldView tripId="TRIP-HV-2" command={commandFor('3')} sketch={sketch} />)
  expect(option('Sơ đồ 2D')).toBeSelected()
  expect(screen.getByText(SKETCH)).toBeOnTheScreen()
  await screen.unmount()
  await renderApp(<HoldView tripId="TRIP-HV-3" command={commandFor('3')} sketch={sketch} />)
  expect(option('Khung 3D')).toBeSelected()
})

test('falls back to 2D with a reason and stays there', async () => {
  const view = await renderApp(<HoldView tripId="TRIP-HV-4" command={commandFor('1')} sketch={sketch} />)

  await pageSays({ kind: 'unavailable', reason: 'webgl' })
  expect(screen.getByText(SKETCH)).toBeOnTheScreen()
  expect(screen.getByText('Máy này không vẽ được khung 3D nên đang dùng sơ đồ 2D.')).toBeOnTheScreen()
  expect(option('Khung 3D')).toBeDisabled()

  await fireEvent.press(option('Khung 3D'))
  expect(screen.queryByTestId('warehouse-3d')).toBeNull()
  expect(screen.getByText(SKETCH)).toBeOnTheScreen()

  await view.unmount()
  await renderApp(<HoldView tripId="TRIP-HV-4" command={commandFor('2')} sketch={sketch} />)
  expect(screen.queryByTestId('warehouse-3d')).toBeNull()
  expect(screen.getByText('Máy này không vẽ được khung 3D nên đang dùng sơ đồ 2D.')).toBeOnTheScreen()
})

test('names every fallback reason', async () => {
  const sentences = {
    'context-lost': 'Khung 3D bị dừng vì máy thiếu bộ nhớ đồ hoạ nên đang dùng sơ đồ 2D.',
    scene: 'Phiên xếp thiếu số đo để dựng khung 3D nên đang dùng sơ đồ 2D.',
    error: 'Khung 3D gặp lỗi nên đang dùng sơ đồ 2D.',
  }
  for (const [reason, sentence] of Object.entries(sentences)) {
    const view = await renderApp(<HoldView tripId={`TRIP-HV-${reason}`} command={commandFor('1')} sketch={sketch} />)
    await pageSays({ kind: 'unavailable', reason })
    expect(screen.getByText(sentence)).toBeOnTheScreen()
    await view.unmount()
  }
})

test('drops the 3D frame while another screen covers the step, without counting it as a failure', async () => {
  // Màn khác (màn xem phương án 3D) chồng lên bước xếp: hai WebView phần cứng cùng lúc trên Android dính lớp phủ (AGENTS.md mục 3)
  jest.useFakeTimers()
  try {
    await renderApp(<HoldView tripId="TRIP-HV-5" command={commandFor('1')} sketch={sketch} />)
    expect(screen.getByTestId('warehouse-3d')).toBeOnTheScreen()

    await act(async () => setScreenFocused(false))
    expect(screen.queryByTestId('warehouse-3d')).toBeNull()
    expect(screen.queryByText(SKETCH)).toBeNull()

    // Màn kia mở lâu hơn thời gian chờ của khung: không phải lỗi của khung
    await act(async () => jest.advanceTimersByTime(FALLBACK_TIMEOUT_MS + 1_000))
    await act(async () => setScreenFocused(true))
    expect(screen.getByTestId('warehouse-3d')).toBeOnTheScreen()
    expect(option('Khung 3D')).toBeSelected()
    expect(option('Khung 3D')).toBeEnabled()
    expect(screen.queryByText(/nên đang dùng sơ đồ 2D/)).toBeNull()
  } finally {
    jest.useRealTimers()
  }
})
