import { configure, fireEvent, screen } from '@testing-library/react-native'

import TripClaimsRoute from '@/app/(app)/trip-claims'
import { ApiError } from '@/data/http'
import { resetMockDb } from '@/data/mock-db'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

import { TripListScreen } from '../TripListScreen'
import * as claimsApi from './trip-claims-api'

/* Lối vào màn Phiếu xin chuyến: nút ở đầu tab Chuyến hàng và route. Kho mẫu không có phiếu xin chuyến nên không có nút, route quay về. */

jest.mock('./trip-claims-api', () => ({
  ...jest.requireActual<typeof import('./trip-claims-api')>('./trip-claims-api'),
  tripClaimsAvailable: jest.fn(),
  fetchPendingClaims: jest.fn(),
}))

const available = jest.mocked(claimsApi.tripClaimsAvailable)
const fetchClaims = jest.mocked(claimsApi.fetchPendingClaims)

const claim = (id: string) => ({
  id,
  tripId: 'TRIP-0041',
  tripName: null,
  departureAt: null,
  origin: null,
  stopCount: 1,
  driverName: 'Trần Văn Dũng',
  driverPhone: null,
  note: null,
  sentAt: '2026-10-15T13:05:00.000Z',
})

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  available.mockReset().mockReturnValue(true)
  fetchClaims.mockReset().mockResolvedValue([claim('1'), claim('2')])
})

test('tab Chuyến hàng có nút Phiếu xin chuyến kèm số phiếu đang chờ, bấm thì mở màn', async () => {
  await renderOfficeScreen(<TripListScreen />, { email: MANAGER_EMAIL })
  await fireEvent.press(await screen.findByRole('button', { name: 'Phiếu xin chuyến (2)' }))
  expect(router.push).toHaveBeenCalledWith('/trip-claims')
})

test('chưa đọc được số phiếu thì nút không kèm số', async () => {
  fetchClaims.mockRejectedValue(new ApiError('SERVER_ERROR'))
  await renderOfficeScreen(<TripListScreen />, { email: MANAGER_EMAIL })
  expect(await screen.findByRole('button', { name: 'Phiếu xin chuyến' })).toBeOnTheScreen()
})

test('kho mẫu không có phiếu xin chuyến: không có nút, không đọc gì', async () => {
  available.mockReturnValue(false)
  await renderOfficeScreen(<TripListScreen />, { email: MANAGER_EMAIL })
  expect(await screen.findByText('15 chuyến · 1 đang vận chuyển')).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: /^Phiếu xin chuyến/ })).toBeNull()
  expect(fetchClaims).not.toHaveBeenCalled()
})

test('route mở màn khi nguồn có phiếu', async () => {
  await renderOfficeScreen(<TripClaimsRoute />, { email: MANAGER_EMAIL })
  expect(await screen.findAllByText('TRIP-0041')).toHaveLength(2)
  expect(router.dismissTo).not.toHaveBeenCalled()
})

test('route của nguồn không có phiếu về tab Chuyến hàng, không đọc gì', async () => {
  available.mockReturnValue(false)
  await renderOfficeScreen(<TripClaimsRoute />, { email: MANAGER_EMAIL })
  expect(router.dismissTo).toHaveBeenCalledWith('/trip-list')
  expect(fetchClaims).not.toHaveBeenCalled()
})
