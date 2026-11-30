import { cleanup, screen } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'

import { resetMockDb } from '@/data/mock-db'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { MANAGER_EMAIL } from '@/test/office-flow'
import { clearStored, signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

// Đi qua router thật và các route của `src/app` (`setup.ts` thay `expo-router` bằng router giả cho các test màn khác).
jest.unmock('expo-router')

/** Các màn của tài xế mở chồng lên thanh tab. */
const DRIVER_SCREENS = ['/driver-history', '/driver-payroll', '/trip/TRIP-001', '/driver-trip/TRIP-001']

async function openApp(url: string) {
  const rendered = renderRouter('src/app', { initialUrl: url })
  await rendered
  return { pathname: () => rendered.getPathname() }
}

beforeEach(() => {
  resetMockDb()
  clearStored()
})

afterEach(async () => {
  // renderRouter bật đồng hồ giả: gỡ cây trước khi trả đồng hồ thật, không thì hẹn giờ dọn của navigator chạy sang test sau
  await cleanup()
  jest.useRealTimers()
  jest.restoreAllMocks()
})

test('tài xế mở được lịch sử chuyến', async () => {
  await signInAs(DRIVER_EMAIL)
  const app = await openApp('/driver-history')
  await screen.findAllByRole('header')
  expect(app.pathname()).toBe('/driver-history')
})

test.each([
  ['nhân viên kho', WAREHOUSE_EMAIL],
  ['quản lý công ty', MANAGER_EMAIL],
])('%s không mở được màn nào của tài xế', async (_role, email) => {
  await signInAs(email)
  for (const url of DRIVER_SCREENS) {
    const app = await openApp(url)
    await screen.findAllByRole('header')
    expect([url, app.pathname()]).not.toEqual([url, url])
    await cleanup()
  }
})
