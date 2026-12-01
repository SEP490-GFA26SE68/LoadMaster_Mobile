import { configure, fireEvent, screen } from '@testing-library/react-native'
import type { ReactElement } from 'react'

import { resetMockDb } from '@/data/mock-db'
import { OverviewScreen } from '@/features/manager/OverviewScreen'
import { LiveTripScreen } from '@/features/monitoring/LiveTripScreen'
import { MonitoringScreen } from '@/features/monitoring/MonitoringScreen'
import { CompanyPayrollScreen } from '@/features/payroll/company/CompanyPayrollScreen'
import { TripDetailScreen } from '@/features/trips/TripDetailScreen'
import { TripListScreen } from '@/features/trips/TripListScreen'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { DISPATCHER_EMAIL, MANAGER_EMAIL, renderOfficeScreen } from '@/test/office-flow'
import { clearStored } from '@/test/render'

// Chỉ trợ lý đọc máy chủ: các màn của quản lý vẫn vẽ bằng kho mẫu.
jest.mock('@/data/config', () => {
  const actual = jest.requireActual<typeof import('@/data/config')>('@/data/config')
  return { ...actual, dataConfig: { ...actual.dataConfig, sources: { ...actual.dataConfig.sources, assistant: 'http' } } }
})

configure({ asyncUtilTimeout: 5000 })

const TRIP = 'TRIP-2026-0914'

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

const SCREENS: readonly (readonly [string, ReactElement, string, string])[] = [
  ['Tổng quan', <OverviewScreen key="overview" />, '/tong-quan', 'Tổng quan'],
  ['Chuyến hàng', <TripListScreen key="trips" />, '/chuyen', 'Chuyến hàng'],
  ['Chi tiết chuyến', <TripDetailScreen key="trip" tripId={TRIP} />, `/chuyen/${TRIP}`, TRIP],
  ['Giám sát', <MonitoringScreen key="monitoring" />, '/giam-sat', 'Giám sát'],
  ['Giám sát một chuyến', <LiveTripScreen key="live" tripId={TRIP} />, '/giam-sat', TRIP],
  ['Bảng lương', <CompanyPayrollScreen key="payroll" />, '/bang-luong', 'Bảng lương'],
]

test.each(SCREENS)('%s: quản lý công ty mở trợ lý kèm màn đang xem', async (_name, ui, page, title) => {
  await renderOfficeScreen(ui, { email: MANAGER_EMAIL })
  await fireEvent.press(await screen.findByRole('button', { name: 'Trợ lý AI' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/assistant', params: { page, title } })
})

test('điều phối viên mở trợ lý kèm màn đang xem', async () => {
  await renderOfficeScreen(<TripListScreen />, { email: DISPATCHER_EMAIL })
  await fireEvent.press(await screen.findByRole('button', { name: 'Trợ lý AI' }))
  expect(router.push).toHaveBeenCalledWith({ pathname: '/assistant', params: { page: '/chuyen', title: 'Chuyến hàng' } })
})
