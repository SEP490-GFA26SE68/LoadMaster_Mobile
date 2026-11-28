import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { AppState, type AppStateStatus } from 'react-native'

import { connectAppFocus } from '@/data/app-focus'
import { ApiError } from '@/data/http'

import { fetchServerPlan } from '../warehouse-server-api'
import type { ServerLoadingSession } from '../warehouse-server-model'
import { useServerPlan } from './useServerWarehouseQueries'

/*
 * Nhịp đọc lại phương án đã duyệt của khung 3D (màn xem phương án): mỗi 10 giây khi app ở tiền cảnh, tối đa 20 phút mỗi lần mở màn, lỗi thì
 * thôi đọc lại — như màn kho của web. Giả giờ toàn bộ: `Date.now()` và hẹn giờ của TanStack Query cùng tiến.
 */

jest.mock('../warehouse-server-api', () => ({ ...jest.requireActual('../warehouse-server-api'), fetchServerPlan: jest.fn() }))
const fetchPlan = jest.mocked(fetchServerPlan)

const PLAN = { tripId: '51' } as unknown as ServerLoadingSession

async function mountPlan() {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const hook = await renderHook(() => useServerPlan('51'), { wrapper })
  await act(() => jest.advanceTimersByTimeAsync(0))
  return hook
}

const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  jest.useFakeTimers()
  fetchPlan.mockReset()
  fetchPlan.mockResolvedValue(PLAN)
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
  focusManager.setFocused(undefined)
})

describe('useServerPlan', () => {
  test('đọc lại mỗi 10 giây khi app ở tiền cảnh', async () => {
    const hook = await mountPlan()
    expect(fetchPlan).toHaveBeenCalledTimes(1)
    expect(fetchPlan).toHaveBeenCalledWith('51')
    await advance(9_000)
    expect(fetchPlan).toHaveBeenCalledTimes(1)
    await advance(1_000)
    expect(fetchPlan).toHaveBeenCalledTimes(2)
    await advance(10_000)
    expect(fetchPlan).toHaveBeenCalledTimes(3)
    await hook.unmount()
  })

  test('quá 20 phút kể từ lúc mở màn thì thôi đọc lại', async () => {
    const hook = await mountPlan()
    await advance(20 * 60_000)
    const read = fetchPlan.mock.calls.length
    expect(read).toBeGreaterThan(100)
    await advance(5 * 60_000)
    expect(fetchPlan).toHaveBeenCalledTimes(read)
    await hook.unmount()
  })

  test('app xuống nền thì không đọc lại; quay lại tiền cảnh thì đọc tiếp', async () => {
    let listener: ((status: AppStateStatus) => void) | undefined
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      listener = handler as (status: AppStateStatus) => void
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>
    })
    const disconnect = connectAppFocus()
    const hook = await mountPlan()
    await act(async () => listener?.('background'))
    await advance(60_000)
    expect(fetchPlan).toHaveBeenCalledTimes(1)
    await act(async () => listener?.('active'))
    await advance(10_000)
    expect(fetchPlan.mock.calls.length).toBeGreaterThan(1)
    await hook.unmount()
    disconnect()
  })

  test('đọc lỗi thì không đọc lại nữa', async () => {
    fetchPlan.mockRejectedValue(new Error('máy chủ lỗi'))
    const hook = await mountPlan()
    expect(hook.result.current.isError).toBe(true)
    await advance(60_000)
    expect(fetchPlan).toHaveBeenCalledTimes(1)
    await hook.unmount()
  })

  test('một lần đọc lại gặp lỗi mạng thì thử lại, màn giữ phương án và đọc tiếp', async () => {
    // Wi-Fi trong kho chập chờn: một lượt trong 120 lượt của 20 phút hỏng không được làm trắng màn và dừng đọc lại
    const hook = await mountPlan()
    fetchPlan.mockRejectedValueOnce(new ApiError('NETWORK_ERROR'))
    await advance(10_000)
    await advance(2_000)
    expect(hook.result.current.isError).toBe(false)
    expect(hook.result.current.data).toBe(PLAN)
    expect(fetchPlan).toHaveBeenCalledTimes(3)
    await advance(10_000)
    expect(fetchPlan).toHaveBeenCalledTimes(4)
    await hook.unmount()
  })

  test('phương án lỗi thời thì không thử lại', async () => {
    fetchPlan.mockRejectedValue(new ApiError('PLAN_STALE', { status: 409 }))
    const hook = await mountPlan()
    await advance(5_000)
    expect(hook.result.current.isError).toBe(true)
    expect(fetchPlan).toHaveBeenCalledTimes(1)
    await hook.unmount()
  })
})
