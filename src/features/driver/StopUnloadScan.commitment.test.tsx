import { act, configure, fireEvent, screen } from '@testing-library/react-native'

import type { ApiClient } from '@/data/http'
import { createMockAuth } from '@/features/auth/auth-mock'
import { fail, fakeDriverBackend, ok, STOP, TRIP, type Call, type Routes } from '@/test/driver-backend'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, renderApp } from '@/test/render'

import { TripScreen } from './TripScreen'

/*
 * Review 2 (BM04) — F-14 "Stop LIFO Unload QR Scan", phía app (TC-F14-Mxx). Màn điểm giao của tài xế (`TripScreen` → `StopView` +
 * `useUnloadVerify`) trên máy chủ giả: quét kiện của điểm đang giao thì ghi dỡ và số kiện còn lại giảm; kiện của điểm khác, kiện dỡ lần
 * hai, hoàn tất điểm khi còn kiện trên xe đều bị chặn, câu báo đọc được (không phải mã thô).
 */

const mockRoutes: Routes = {}
let mockBackend: { readonly client: ApiClient; readonly calls: Call[] } | undefined

jest.mock('@/data/config', () => {
  const actual = jest.requireActual<typeof import('@/data/config')>('@/data/config')
  return { ...actual, dataConfig: { ...actual.dataConfig, sources: { ...actual.dataConfig.sources, driver: 'http' } } }
})

jest.mock('./driver-http', () => {
  const actual = jest.requireActual<typeof import('./driver-http')>('./driver-http')
  return {
    httpDriverApi: () =>
      actual.httpDriverApi({
        client: () => {
          if (mockBackend === undefined) throw new Error('chưa dựng máy chủ giả')
          return mockBackend.client
        },
        userId: () => '15',
      }),
  }
})

configure({ asyncUtilTimeout: 5000 })

/** Điểm 1 của chuyến 41 (DS-05b: tài xế đang ở điểm 1), đã đến, hai kiện của điểm này chưa dỡ. */
const STOP_1 = { ...STOP, stopId: 901, stopSequence: 1 }

function serve(routes: Routes) {
  for (const key of Object.keys(mockRoutes)) delete mockRoutes[key]
  Object.assign(mockRoutes, routes)
}

/** Điểm 1 đọc lại theo `unloaded` (mã kiện đã dỡ) mỗi lần màn đọc. */
function stopRoutes(unloaded: Set<number>, extra: Routes = {}): Routes {
  return {
    'GET /api/driver/trips': () => ok([TRIP]),
    'GET /api/driver/trips/41/current-stop': () =>
      ok({ ...STOP_1, packages: STOP_1.packages.map((pkg) => ({ ...pkg, unloaded: unloaded.has(pkg.packageId) })) }),
    ...extra,
  }
}

const posts = () => mockBackend?.calls.filter((call) => call.method === 'POST') ?? []

async function openStop() {
  await renderApp(<TripScreen tripId="41" />, { auth: createMockAuth() })
  expect(await screen.findByRole('header', { name: 'Điểm 1 / 3' })).toBeOnTheScreen()
}

async function openSheet() {
  await fireEvent.press(await screen.findByRole('button', { name: 'Đối chiếu kiện dỡ' }))
}

/** Camera đọc thấy `data` một lần; chờ lượt ghi chạy xong. */
async function scan(data: string) {
  await fireEvent(screen.getByTestId('qr-camera', { includeHiddenElements: true }), 'barcodeScanned', { data })
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
}

async function typeCode(code: string) {
  await fireEvent.press(await screen.findByRole('tab', { name: 'Gõ mã' }))
  await fireEvent.changeText(screen.getByLabelText('Mã QR hoặc mã bên gửi'), code)
  await fireEvent.press(screen.getByRole('button', { name: 'Đối chiếu mã' }))
}

beforeAll(() => {
  mockBackend = fakeDriverBackend(mockRoutes)
})

beforeEach(() => {
  clearStored()
  resetNativeMocks()
  mockBackend?.calls.splice(0)
})

describe('F-14 Stop unload QR scan (mobile client)', () => {
  it('TC-F14-M01 – scanning a box of the current stop confirms the unload (method QR) and lowers the remaining count', async () => {
    const unloaded = new Set<number>()
    serve(
      stopRoutes(unloaded, {
        'POST /api/driver/packages/7001/unload': () => {
          unloaded.add(7001)
          return ok({ remainingPackagesCount: 1 })
        },
      }),
    )
    await openStop()
    expect(screen.getByText('Còn 2 kiện chưa dỡ')).toBeOnTheScreen()

    await openSheet()
    await scan('lm-qr-7001')
    expect(await screen.findByText('Vừa dỡ DMX-01 · Tủ lạnh 180L.')).toBeOnTheScreen()
    expect(await screen.findByText('Còn 1 kiện chưa dỡ')).toBeOnTheScreen()
    expect(posts()).toEqual([
      expect.objectContaining({ path: '/api/driver/packages/7001/unload', query: { driverId: '15' }, body: { method: 'QR' } }),
    ])
  })

  it('Dỡ cả điểm – scanning one QR unloads every remaining package of the current stop', async () => {
    const unloaded = new Set<number>()
    serve(
      stopRoutes(unloaded, {
        'POST /api/driver/packages/7001/unload': () => {
          unloaded.add(7001)
          return ok({ remainingPackagesCount: 1 })
        },
        'POST /api/driver/packages/7002/unload': () => {
          unloaded.add(7002)
          return ok({ remainingPackagesCount: 0 })
        },
      }),
    )
    await openStop()
    expect(screen.getByText('Còn 2 kiện chưa dỡ')).toBeOnTheScreen()

    await fireEvent.press(await screen.findByRole('button', { name: 'Dỡ cả điểm' }))
    expect(await screen.findByRole('header', { name: 'Dỡ hết kiện tại điểm 1' })).toBeOnTheScreen()
    expect(screen.queryByRole('tab', { name: 'Xác nhận tay' })).toBeNull()
    await scan('lm-qr-7001')
    expect(await screen.findByText('Mọi kiện của điểm này đã dỡ.')).toBeOnTheScreen()
    expect(screen.queryByRole('header', { name: 'Dỡ hết kiện tại điểm 1' })).toBeNull()
    expect(posts()).toEqual([
      expect.objectContaining({ path: '/api/driver/packages/7001/unload', query: { driverId: '15' }, body: { method: 'QR' } }),
      expect.objectContaining({ path: '/api/driver/packages/7002/unload', query: { driverId: '15' }, body: { method: 'QR' } }),
    ])
  })

  it('TC-F14-M02 – a Stop 3 box scanned at Stop 1 is refused on the device with a readable message; nothing is sent', async () => {
    serve(stopRoutes(new Set()))
    await openStop()

    await openSheet()
    // Mã QR của một kiện thuộc điểm 3: không nằm trong danh sách kiện của điểm đang giao
    await scan('lm-qr-9301')
    expect(await screen.findByText('Mã lm-qr-9301 không khớp kiện nào của điểm đang giao.')).toBeOnTheScreen()
    expect(screen.getByText('Còn 2 kiện chưa dỡ')).toBeOnTheScreen()
    expect(posts()).toHaveLength(0)
  })

  it('TC-F14-M03 – server WRONG_DELIVERY_STOP is shown as the translated wrong-stop message, not the raw code', async () => {
    serve(stopRoutes(new Set(), { 'POST /api/driver/packages/7001/unload': () => fail(400, 'WRONG_DELIVERY_STOP') }))
    await openStop()

    await openSheet()
    await scan('lm-qr-7001')
    expect(await screen.findByText('Kiện DMX-01 không thuộc điểm đang giao. Chưa ghi gì — để kiện lại trên xe.')).toBeOnTheScreen()
    expect(screen.queryByText(/WRONG_DELIVERY_STOP/)).toBeNull()
    expect(screen.getByText('Còn 2 kiện chưa dỡ')).toBeOnTheScreen()
  })

  it('TC-F14-M04 – a second unload of the same box is stopped by the app; server DUPLICATE_UNLOAD reads as "already unloaded"', async () => {
    const unloaded = new Set<number>()
    serve(
      stopRoutes(unloaded, {
        'POST /api/driver/packages/7001/unload': () => {
          unloaded.add(7001)
          return ok({ remainingPackagesCount: 1 })
        },
        'POST /api/driver/packages/7002/unload': () => fail(409, 'DUPLICATE_UNLOAD'),
      }),
    )
    await openStop()

    await openSheet()
    await scan('lm-qr-7001')
    expect(await screen.findByText('Còn 1 kiện chưa dỡ')).toBeOnTheScreen()
    // Lần hai cùng kiện (gõ mã): app đã biết kiện đã dỡ, không gửi lại
    await typeCode('DMX-01')
    expect(await screen.findByText('Kiện DMX-01 đã được ghi dỡ rồi.')).toBeOnTheScreen()
    expect(posts().filter((call) => call.path === '/api/driver/packages/7001/unload')).toHaveLength(1)

    // Kiện máy khác vừa dỡ (máy chủ báo 409 DUPLICATE_UNLOAD): cùng câu, không phải mã thô
    await typeCode('7002')
    expect(await screen.findByText('Kiện 7002 đã được ghi dỡ rồi.')).toBeOnTheScreen()
    expect(screen.queryByText(/DUPLICATE_UNLOAD/)).toBeNull()
  })

  it('TC-F14-M05 – "Complete stop" stays disabled while a box of the stop is still on the truck', async () => {
    serve(stopRoutes(new Set([7001])))
    await openStop()

    expect(screen.getByText('Còn 1 kiện chưa dỡ')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Hoàn tất điểm giao' })).toBeDisabled()
    await fireEvent.press(screen.getByRole('button', { name: 'Hoàn tất điểm giao' }))
    expect(screen.queryByRole('button', { name: 'Hoàn tất' })).toBeNull()
    expect(posts()).toHaveLength(0)
  })

  it('TC-F14-M06 – server INCOMPLETE_STOP_UNLOAD on complete is shown as a readable message naming the stop', async () => {
    serve(stopRoutes(new Set([7001, 7002]), { 'POST /api/driver/stops/901/complete': () => fail(400, 'INCOMPLETE_STOP_UNLOAD') }))
    await openStop()

    await fireEvent.press(await screen.findByRole('button', { name: 'Hoàn tất điểm giao' }))
    await fireEvent.press(await screen.findByRole('button', { name: 'Hoàn tất' }))
    expect(await screen.findByText('Máy chủ chưa cho hoàn tất điểm Điện máy Xanh Biên Hoà: còn kiện chưa dỡ.')).toBeOnTheScreen()
    expect(screen.queryByText(/INCOMPLETE_STOP_UNLOAD/)).toBeNull()
    expect(posts()).toEqual([expect.objectContaining({ path: '/api/driver/stops/901/complete' })])
  })
})
