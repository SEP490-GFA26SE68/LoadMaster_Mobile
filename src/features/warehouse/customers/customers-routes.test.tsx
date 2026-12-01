import { cleanup, configure, screen } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'

import { resetMockDb } from '@/data/mock-db'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { DISPATCHER_EMAIL, MANAGER_EMAIL } from '@/test/office-flow'
import { clearStored, signInAs } from '@/test/render'
import { WAREHOUSE_EMAIL } from '@/test/warehouse-flow'

// Đi qua router thật khi nguồn có khách gửi hàng: route chỉ mở cho nhân viên kho.
jest.unmock('expo-router')

jest.mock('./customers-api', () => ({
  shippingCustomersCapabilities: () => ({ customers: true }),
  fetchShippingCustomers: async () => [],
}))

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  resetMockDb()
  clearStored()
})

afterEach(async () => {
  await cleanup()
  jest.useRealTimers()
})

async function open(email: string) {
  await signInAs(email)
  const rendered = renderRouter('src/app', { initialUrl: '/warehouse-customers' })
  await rendered
  return { pathname: () => rendered.getPathname() }
}

test('nhân viên kho mở được màn', async () => {
  const { pathname } = await open(WAREHOUSE_EMAIL)
  expect(await screen.findByRole('header', { name: 'Khách gửi hàng' })).toBeOnTheScreen()
  expect(pathname()).toBe('/warehouse-customers')
})

test.each([MANAGER_EMAIL, DISPATCHER_EMAIL, DRIVER_EMAIL])('%s không mở được màn', async (email) => {
  const { pathname } = await open(email)
  await screen.findAllByRole('header')
  expect(pathname()).not.toBe('/warehouse-customers')
})
