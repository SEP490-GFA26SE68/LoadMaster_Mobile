import { configure, fireEvent, screen } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored, renderApp, signInAs } from '@/test/render'

import * as supportApi from './support-api'
import { SupportListScreen } from './SupportListScreen'

configure({ asyncUtilTimeout: 5000 })

const SUPPORTER_EMAIL = 'hotro@loadmaster.vn'

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.clearAllMocks()
})

afterEach(() => jest.restoreAllMocks())

const show = (locale: 'vi' | 'en' = 'vi') => renderApp(<SupportListScreen />, { auth: createMockAuth(), locale })

/** Tài xế gửi hai yêu cầu: yêu cầu thứ nhất đội hỗ trợ đã đóng. */
async function sendTwo() {
  await signInAs(DRIVER_EMAIL)
  const db = getMockDb()
  const closed = await db.createSupportTicket({ kind: 'BILLING', title: 'Sai phiếu lương', description: 'Thiếu một chuyến.' })
  const open = await db.createSupportTicket({ kind: 'TECHNICAL', title: 'Không quét được mã QR', description: 'Camera đen.' })
  await db.authenticate(SUPPORTER_EMAIL, SEED_PASSWORD)
  await db.setSupportTicketStatus(closed.id, 'CLOSED')
  await signInAs(DRIVER_EMAIL)
  return { open, closed }
}

test('chưa gửi yêu cầu nào: màn nói vậy, vẫn gửi được yêu cầu mới', async () => {
  await signInAs(DRIVER_EMAIL)
  await show()
  expect(await screen.findByText('Chưa có yêu cầu nào')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Gửi yêu cầu mới' }))
  expect(router.push).toHaveBeenCalledWith('/support/new')
})

test('mỗi yêu cầu có tiêu đề, mã, loại, trạng thái bằng chữ; bấm mở trao đổi', async () => {
  const { open } = await sendTwo()
  await show()
  const row = await screen.findByRole('button', { name: /Mở yêu cầu Không quét được mã QR/ })
  expect(row).toHaveAccessibleName(/, Mở, /)
  expect(row).toHaveAccessibleName(/, Kỹ thuật, /)
  expect(row).toHaveAccessibleName(new RegExp(`, ${open.id}, `))
  expect(screen.getByRole('button', { name: /Sai phiếu lương.*Đã đóng/ })).toBeOnTheScreen()
  expect(screen.getByText('Thanh toán')).toBeOnTheScreen()

  await fireEvent.press(row)
  expect(router.push).toHaveBeenCalledWith({ pathname: '/support/[ticketId]', params: { ticketId: open.id } })
})

test('đọc lỗi thì báo lỗi, thử lại được', async () => {
  await signInAs(DRIVER_EMAIL)
  const list = jest.spyOn(supportApi, 'listMySupportTickets').mockRejectedValueOnce(new Error('hỏng'))
  await show()
  await fireEvent.press(await screen.findByRole('button', { name: 'Thử lại' }))
  expect(await screen.findByText('Chưa có yêu cầu nào')).toBeOnTheScreen()
  expect(list).toHaveBeenCalledTimes(2)
})

test('tiếng Anh', async () => {
  await signInAs(DRIVER_EMAIL)
  await show('en')
  expect(await screen.findByText('No request yet')).toBeOnTheScreen()
  expect(screen.getByRole('header', { name: 'Support requests' })).toBeOnTheScreen()
})
