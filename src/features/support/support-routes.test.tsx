import { cleanup, screen } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'

import { resetMockDb } from '@/data/mock-db'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { MANAGER_EMAIL } from '@/test/office-flow'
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

async function open(email: string, url: string) {
  await signInAs(email)
  const rendered = renderRouter('src/app', { initialUrl: url })
  await rendered
  return { pathname: () => rendered.getPathname() }
}

test.each([
  ['tài xế', DRIVER_EMAIL],
  ['nhân viên kho', WAREHOUSE_EMAIL],
  ['quản lý công ty', MANAGER_EMAIL],
])('%s mở được danh sách yêu cầu và form gửi', async (_role, email) => {
  const list = await open(email, '/support')
  expect(await screen.findByRole('header', { name: 'Yêu cầu hỗ trợ' })).toBeOnTheScreen()
  expect(list.pathname()).toBe('/support')
  await cleanup()

  const form = await open(email, '/support/new')
  expect(await screen.findByRole('header', { name: 'Gửi yêu cầu hỗ trợ' })).toBeOnTheScreen()
  expect(form.pathname()).toBe('/support/new')
})

test('mở thẳng trao đổi của một yêu cầu', async () => {
  const rendered = await open(DRIVER_EMAIL, '/support/TKT-404')
  expect(await screen.findByRole('header', { name: 'Trao đổi với đội hỗ trợ' })).toBeOnTheScreen()
  expect(rendered.pathname()).toBe('/support/TKT-404')
})

test('vai trò không gửi yêu cầu hỗ trợ không mở được màn', async () => {
  const rendered = await open('hotro@loadmaster.vn', '/support')
  await screen.findAllByRole('header')
  expect(rendered.pathname()).not.toBe('/support')
})
