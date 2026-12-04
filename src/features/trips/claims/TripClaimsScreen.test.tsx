import { configure, fireEvent, screen } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import * as claimsApi from './trip-claims-api'
import type { PendingTripClaim } from './trip-claims-model'
import { TripClaimsScreen } from './TripClaimsScreen'

/* Màn Phiếu xin chuyến của nguồn máy chủ: chỉ xem, chạm một phiếu mở chi tiết chuyến của phiếu đó. */

jest.mock('./trip-claims-api', () => ({
  ...jest.requireActual<typeof import('./trip-claims-api')>('./trip-claims-api'),
  fetchPendingClaims: jest.fn(),
}))

const fetchClaims = jest.mocked(claimsApi.fetchPendingClaims)

const CLAIM: PendingTripClaim = {
  id: '71',
  tripId: 'TRIP-0041',
  tripName: 'Tuyến Biên Hoà',
  departureAt: '2026-10-16T00:30:00.000Z',
  origin: 'Kho Long Bình',
  stopCount: 2,
  driverName: 'Trần Văn Dũng',
  driverPhone: '0901 234 567',
  note: 'Em chạy tuyến này quen rồi',
  sentAt: '2026-10-15T13:05:00.000Z',
}

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  fetchClaims.mockReset()
})

const open = () => renderOfficeScreen(<TripClaimsScreen />, { email: MANAGER_EMAIL })

test('mỗi phiếu có chuyến, giờ xuất phát, kho, số điểm, tài xế, lời nhắn và giờ gửi; chạm thì mở chuyến', async () => {
  fetchClaims.mockResolvedValue([CLAIM])
  await open()
  expect(await screen.findByText('Tuyến Biên Hoà')).toBeOnTheScreen()
  for (const text of [
    'TRIP-0041',
    'Xuất phát: 07:30 · 16/10/2026',
    'Kho xuất phát: Kho Long Bình',
    '2 điểm giao',
    'Trần Văn Dũng',
    '0901 234 567',
    'Lời nhắn: Em chạy tuyến này quen rồi',
    'Gửi lúc 20:05 · 15/10/2026',
  ]) {
    expect(screen.getByText(text)).toBeOnTheScreen()
  }
  expect(screen.getByText('Duyệt hoặc từ chối phiếu là việc của điều phối viên trên bản web.')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: /^TRIP-0041, Tuyến Biên Hoà/ }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/trip-detail/[tripId]', params: { tripId: 'TRIP-0041' } })
})

test('phần máy chủ để trống thì nói rõ là chưa có', async () => {
  fetchClaims.mockResolvedValue([{ ...CLAIM, tripName: null, departureAt: null, origin: null, driverPhone: null, note: null }])
  await open()
  expect(await screen.findByText('Chuyến chưa có tên')).toBeOnTheScreen()
  expect(screen.getByText('Chưa có giờ xuất phát')).toBeOnTheScreen()
  expect(screen.getByText('Kho xuất phát: Chưa có thông tin')).toBeOnTheScreen()
  expect(screen.getByText('Chưa có số điện thoại')).toBeOnTheScreen()
  expect(screen.queryByText(/^Lời nhắn/)).toBeNull()
})

test('không phiếu nào chờ là trạng thái rỗng', async () => {
  fetchClaims.mockResolvedValue([])
  await open()
  expect(await screen.findByText('Chưa có phiếu xin chuyến nào đang chờ')).toBeOnTheScreen()
})

test('đọc lỗi thì nói lý do và thử lại được', async () => {
  fetchClaims.mockRejectedValueOnce(new ApiError('NETWORK_ERROR')).mockResolvedValueOnce([CLAIM])
  await open()
  await fireEvent.press(await screen.findByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByText('Tuyến Biên Hoà')).toBeOnTheScreen()
})
