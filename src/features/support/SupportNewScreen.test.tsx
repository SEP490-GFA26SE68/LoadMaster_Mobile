import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { MAX_SUPPORT_IMAGES } from '@/lib/mock-db'
import { pickImages } from '@/lib/pick-images'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { resetNativeMocks, router } from '@/test/native-mocks'
import { clearStored, renderApp, signInAs } from '@/test/render'

import * as supportApi from './support-api'
import { SupportNewScreen } from './SupportNewScreen'

jest.mock('@/lib/pick-images', () => ({ pickImages: jest.fn() }))

configure({ asyncUtilTimeout: 5000 })

const pick = jest.mocked(pickImages)
const image = (index: number) => `data:image/jpeg;base64,ANH${index}`

beforeEach(async () => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.clearAllMocks()
  pick.mockReset()
  await signInAs(DRIVER_EMAIL)
})

afterEach(() => jest.restoreAllMocks())

async function show() {
  await renderApp(<SupportNewScreen />, { auth: createMockAuth() })
  await screen.findByRole('button', { name: 'Gửi yêu cầu' })
}

async function fill({ title = 'Không quét được mã QR', description = 'Camera đen.' } = {}) {
  await fireEvent.changeText(screen.getByLabelText('Tiêu đề'), title)
  await fireEvent.changeText(screen.getByLabelText('Mô tả'), description)
}

const send = () => fireEvent.press(screen.getByRole('button', { name: 'Gửi yêu cầu' }))

test('gửi yêu cầu rồi mở trao đổi của nó, kèm dấu vừa gửi', async () => {
  await show()
  await fireEvent.press(screen.getByRole('radio', { name: 'Thanh toán' }))
  await fill({ title: 'Sai phiếu lương', description: 'Thiếu một chuyến.' })
  await send()
  await waitFor(() => expect(router.replace).toHaveBeenCalledTimes(1))
  const [ticket] = await getMockDb().listSupportTickets()
  expect(ticket).toMatchObject({ kind: 'BILLING', title: 'Sai phiếu lương', description: 'Thiếu một chuyến.' })
  expect(router.replace).toHaveBeenCalledWith({ pathname: '/support/[ticketId]', params: { ticketId: ticket?.id, sent: '1' } })
})

test('mở ra là loại Kỹ thuật; thiếu tiêu đề và mô tả thì báo ở ô, không gửi', async () => {
  const create = jest.spyOn(supportApi, 'createSupportTicket')
  await show()
  expect(screen.getByRole('radio', { name: 'Kỹ thuật' })).toBeChecked()
  await send()
  expect(await screen.findByText('Nhập tiêu đề')).toBeOnTheScreen()
  expect(screen.getByText('Nhập mô tả')).toBeOnTheScreen()
  expect(create).not.toHaveBeenCalled()
})

test('ảnh đính kèm: chọn thêm trong số còn lại, xoá được, gửi cùng yêu cầu', async () => {
  await show()
  pick.mockResolvedValueOnce([image(1), image(2)])
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn ảnh' }))
  expect(await screen.findByText('2/5 ảnh')).toBeOnTheScreen()
  expect(pick).toHaveBeenCalledWith(MAX_SUPPORT_IMAGES)

  await fireEvent.press(screen.getByRole('button', { name: 'Xóa ảnh 1' }))
  expect(screen.getByText('1/5 ảnh')).toBeOnTheScreen()

  pick.mockResolvedValueOnce([image(3)])
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn ảnh' }))
  expect(await screen.findByText('2/5 ảnh')).toBeOnTheScreen()
  expect(pick).toHaveBeenLastCalledWith(MAX_SUPPORT_IMAGES - 1)

  await fill()
  await send()
  await waitFor(() => expect(router.replace).toHaveBeenCalled())
  expect((await getMockDb().listSupportTickets())[0]?.attachments).toEqual([image(2), image(3)])
})

test('đủ năm ảnh thì không chọn thêm được', async () => {
  await show()
  pick.mockResolvedValueOnce([1, 2, 3, 4, 5].map(image))
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn ảnh' }))
  expect(await screen.findByText('5/5 ảnh')).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Chọn ảnh' })).toBeDisabled()
})

test('ảnh không đọc được thì nói vậy, giữ ảnh đã chọn', async () => {
  await show()
  pick.mockResolvedValueOnce([image(1)])
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn ảnh' }))
  await screen.findByText('1/5 ảnh')
  pick.mockRejectedValueOnce(new Error('hỏng'))
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn ảnh' }))
  expect(await screen.findByText('Không đọc được ảnh. Vui lòng thử lại.')).toBeOnTheScreen()
  expect(screen.getByText('1/5 ảnh')).toBeOnTheScreen()
})

test('nguồn từ chối thì báo lỗi, giữ chữ đang nhập', async () => {
  jest.spyOn(supportApi, 'createSupportTicket').mockRejectedValue(new Error('hỏng'))
  await show()
  await fill()
  await send()
  expect(await screen.findByText('Có lỗi xảy ra. Thử lại sau.')).toBeOnTheScreen()
  expect(screen.getByLabelText('Tiêu đề')).toHaveProp('value', 'Không quét được mã QR')
  expect(router.replace).not.toHaveBeenCalled()
})
