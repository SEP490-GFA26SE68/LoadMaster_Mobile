import { cleanup, configure, screen } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'

import { resetMockDb } from '@/data/mock-db'
import { DISPATCHER_EMAIL, MANAGER_EMAIL } from '@/test/office-flow'
import { clearStored, signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

// Đi qua router thật và các route của `src/app`: màn chỉ xem của quản lý công ty và cổng của nó.
jest.unmock('expo-router')

configure({ asyncUtilTimeout: 5000 })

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

const SCREENS = [
  ['/company-requirements', 'Yêu cầu giao'],
  ['/company-requirements/REQ-001', 'Yêu cầu REQ-001'],
  ['/fleet', 'Đội xe'],
  ['/fleet/VEHICLE-002', 'Hyundai HD210 · 60C-446.32'],
  ['/company-packages', 'Kho kiện'],
  ['/company-packages/PK-0088', 'Kiện PT-QNH-2609-05'],
] as const

test.each(SCREENS)('quản lý công ty mở được %s', async (url, title) => {
  const rendered = await open(MANAGER_EMAIL, url)
  expect(await screen.findByRole('header', { name: title })).toBeOnTheScreen()
  expect(rendered.pathname()).toBe(url)
})

test('kho mẫu không có kho bãi: không mở được màn đó', async () => {
  const rendered = await open(MANAGER_EMAIL, '/company-warehouses')
  await screen.findAllByRole('header')
  expect(rendered.pathname()).not.toBe('/company-warehouses')
})

// Điều phối viên có quyền xem cả bốn màn nhưng màn của họ ở bản web; nhân viên kho chỉ có kho kiện. Thêm, sửa kiện không phải việc của quản lý công ty
const CLOSED = [
  ...SCREENS.map(([url]) => [DISPATCHER_EMAIL, url] as const),
  ...SCREENS.filter(([url]) => !url.startsWith('/company-packages')).map(([url]) => [WAREHOUSE_EMAIL, url] as const),
  [MANAGER_EMAIL, '/company-packages/new'],
  [MANAGER_EMAIL, '/company-packages/edit/PK-0088'],
] as const

test.each(CLOSED)('%s không mở được %s', async (email, url) => {
  const rendered = await open(email, url)
  await screen.findAllByRole('header')
  expect(rendered.pathname()).not.toBe(url)
})
