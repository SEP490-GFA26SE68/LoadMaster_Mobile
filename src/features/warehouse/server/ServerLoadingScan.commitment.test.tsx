import { act, configure, fireEvent, screen } from '@testing-library/react-native'

import type { ApiClient } from '@/data/http'
import { fakeDriverBackend } from '@/test/driver-backend'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored } from '@/test/render'
import { renderWarehouseScreen } from '@/test/warehouse-flow'
import { fail, loadingDto, ok, type Call, type Routes } from '@/test/warehouse-backend'

import { ServerLoadingSessionScreen } from './ServerLoadingSessionScreen'

/*
 * Review 2 (BM04) — F-13 "Warehouse Step-Order QR Scan", phía app (TC-F13-Mxx). Màn xếp của phiên máy chủ (`ServerLoadingView` +
 * `useServerLoadVerify`) trên máy chủ giả: quét đúng kiện của bước thì ghi và sang bước kế; kiện của bước khác bị app chặn; lỗi thứ tự /
 * mã / hoàn tất thiếu kiện của máy chủ hiện bằng câu đã dịch (`backendErrors`), không phải mã thô.
 */

const mockRoutes: Routes = {}
let mockBackend: { readonly client: ApiClient; readonly calls: Call[] } | undefined

jest.mock('@/data/config', () => {
  const actual = jest.requireActual<typeof import('@/data/config')>('@/data/config')
  return { ...actual, dataConfig: { ...actual.dataConfig, sources: { ...actual.dataConfig.sources, warehouse: 'http' } } }
})

jest.mock('../warehouse-http', () => {
  const actual = jest.requireActual<typeof import('../warehouse-http')>('../warehouse-http')
  return {
    httpWarehouseApi: () =>
      actual.httpWarehouseApi({
        client: () => {
          if (mockBackend === undefined) throw new Error('chưa dựng máy chủ giả')
          return mockBackend.client
        },
      }),
  }
})

configure({ asyncUtilTimeout: 5000 })

const SESSION = '/api/warehouse/tasks/51'

function serve(session: () => unknown, extra: Routes = {}) {
  for (const key of Object.keys(mockRoutes)) delete mockRoutes[key]
  Object.assign(mockRoutes, { [`GET ${SESSION}`]: () => ok(session()), ...extra })
}

const posts = () => mockBackend?.calls.filter((call) => call.method === 'POST') ?? []

const renderSession = () => renderWarehouseScreen(<ServerLoadingSessionScreen tripId="51" />)

/** Mở tờ đối chiếu (mặc định ở tab quét QR) bằng nút chính của bước. */
async function openSheet() {
  await fireEvent.press(screen.getByRole('button', { name: 'Đối chiếu kiện' }))
}

/** Camera đọc thấy `data` một lần; chờ lượt ghi chạy xong. */
async function scan(data: string) {
  await fireEvent(screen.getByTestId('qr-camera', { includeHiddenElements: true }), 'barcodeScanned', { data })
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
}

async function typeCode(code: string) {
  await fireEvent.press(await screen.findByRole('tab', { name: 'Gõ mã' }))
  await fireEvent.changeText(screen.getByLabelText('Mã kiện'), code)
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

describe('F-13 Warehouse step-order QR scan (mobile client)', () => {
  it('TC-F13-M01 – scanning the QR of the expected box confirms it (method QR) and advances to the next step', async () => {
    let statuses = ['PENDING', 'PENDING']
    serve(() => loadingDto(statuses), {
      'POST /api/warehouse/placements/901/confirm': () => {
        statuses = ['CONFIRMED', 'PENDING']
        return ok(null)
      },
    })
    await renderSession()
    expect(await screen.findByText('Kiện cần xếp — bước 1 / 2')).toBeOnTheScreen()

    await openSheet()
    await scan('LM-QR-0001')
    expect(await screen.findByText('Đã xếp Tủ lạnh 1.')).toBeOnTheScreen()
    expect(await screen.findByText('Kiện cần xếp — bước 2 / 2')).toBeOnTheScreen()
    expect(posts()).toEqual([
      expect.objectContaining({ path: '/api/warehouse/placements/901/confirm', body: { tripId: 51, method: 'QR', code: 'LM-QR-0001' } }),
    ])
  })

  it('Xếp cả điểm – scanning one QR loads every remaining package of that stop in order', async () => {
    let statuses = ['PENDING', 'PENDING']
    serve(() => loadingDto(statuses), {
      'POST /api/warehouse/placements/901/confirm': () => {
        statuses = ['CONFIRMED', 'PENDING']
        return ok(null)
      },
      'POST /api/warehouse/placements/902/confirm': () => {
        statuses = ['CONFIRMED', 'CONFIRMED']
        return ok(null)
      },
    })
    await renderSession()
    expect(await screen.findByText('Kiện cần xếp — bước 1 / 2')).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Xếp cả điểm' }))
    await scan('LM-QR-0001')
    expect(await screen.findByText('Đã xếp 2 kiện của điểm 1 lên xe.')).toBeOnTheScreen()
    expect(posts()).toEqual([
      expect.objectContaining({ path: '/api/warehouse/placements/901/confirm', body: { tripId: 51, method: 'QR', code: 'LM-QR-0001' } }),
      expect.objectContaining({ path: '/api/warehouse/placements/902/confirm', body: { tripId: 51, method: 'QR', code: 'lm-qr-0002' } }),
    ])
  })

  it('TC-F13-M02 – scanning the QR of a later step is blocked on the device and nothing is sent', async () => {
    serve(() => loadingDto(['PENDING', 'PENDING']))
    await renderSession()
    expect(await screen.findByText('Kiện cần xếp — bước 1 / 2')).toBeOnTheScreen()

    await openSheet()
    await scan('lm-qr-0002')
    expect(
      await screen.findByText('Mã lm-qr-0002 không phải kiện của bước này (Tủ lạnh 1). Chưa ghi gì — xếp theo đúng thứ tự.'),
    ).toBeOnTheScreen()
    expect(posts()).toHaveLength(0)
    expect(screen.getByText('Kiện cần xếp — bước 1 / 2')).toBeOnTheScreen()
  })

  it('TC-F13-M03 – server INVALID_SEQUENCE_ORDER is shown as the translated message, not the raw code, and the step does not advance', async () => {
    serve(() => loadingDto(['PENDING', 'PENDING']), {
      'POST /api/warehouse/placements/901/confirm': () => fail(400, 'INVALID_SEQUENCE_ORDER'),
    })
    await renderSession()
    expect(await screen.findByText('Kiện cần xếp — bước 1 / 2')).toBeOnTheScreen()

    await openSheet()
    await scan('lm-qr-0001')
    expect(await screen.findByText('Chưa tới lượt kiện này — xếp theo đúng thứ tự.')).toBeOnTheScreen()
    expect(screen.queryByText(/INVALID_SEQUENCE_ORDER/)).toBeNull()
    expect(screen.queryByText('Đã xếp Tủ lạnh 1.')).toBeNull()
    expect(screen.getByText('Kiện cần xếp — bước 1 / 2')).toBeOnTheScreen()
    expect(posts()).toHaveLength(1)
  })

  it('TC-F13-M04 – server PACKAGE_CODE_MISMATCH while loading is shown as the translated message', async () => {
    serve(() => loadingDto(['PENDING', 'PENDING']), {
      'POST /api/warehouse/placements/901/confirm': () => fail(400, 'PACKAGE_CODE_MISMATCH'),
    })
    await renderSession()
    expect(await screen.findByText('Kiện cần xếp — bước 1 / 2')).toBeOnTheScreen()

    await openSheet()
    await typeCode('DMX-01')
    expect(
      await screen.findByText('Mã không khớp kiện cần xác nhận trong phiên xếp này. Hãy kiểm tra Package Code trên nhãn.'),
    ).toBeOnTheScreen()
    expect(screen.queryByText(/PACKAGE_CODE_MISMATCH/)).toBeNull()
    expect(screen.getByText('Kiện cần xếp — bước 1 / 2')).toBeOnTheScreen()
  })

  it('TC-F13-M05 – completing loading that the server finds incomplete shows INCOMPLETE_LOADING as a readable message', async () => {
    serve(() => loadingDto(['CONFIRMED', 'CONFIRMED']), {
      'POST /api/warehouse/tasks/51/complete': () => fail(400, 'INCOMPLETE_LOADING'),
    })
    await renderSession()
    await fireEvent.press(await screen.findByRole('button', { name: 'Hoàn tất xếp hàng' }))
    expect(await screen.findByText('Còn kiện chưa xếp, chưa hoàn tất được.')).toBeOnTheScreen()
    expect(screen.queryByText(/INCOMPLETE_LOADING/)).toBeNull()
    expect(screen.queryByRole('header', { name: 'Đã xếp xong chuyến TRIP-0051' })).toBeNull()
    expect(posts()).toEqual([expect.objectContaining({ path: '/api/warehouse/tasks/51/complete' })])
  })
})
