import { cleanup, screen } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'

import { resetMockDb } from '@/data/mock-db'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { DISPATCHER_EMAIL, MANAGER_EMAIL } from '@/test/office-flow'
import { clearStored, signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

// Đi qua router thật và các route của `src/app` (`setup.ts` thay `expo-router` bằng router giả cho các test màn khác).
jest.unmock('expo-router')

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

test.each([
  ['tài xế', DRIVER_EMAIL],
  ['nhân viên kho', WAREHOUSE_EMAIL],
  ['quản lý công ty', MANAGER_EMAIL],
  ['điều phối viên', DISPATCHER_EMAIL],
])('%s mở được màn trợ lý', async (_role, email) => {
  await signInAs(email)
  const rendered = renderRouter('src/app', { initialUrl: '/assistant' })
  await rendered
  await screen.findAllByRole('header')
  expect(rendered.getPathname()).toBe('/assistant')
})
