import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native'

import { getMockDb, resetMockDb } from '@/data/mock-db'
import { createMockAuth } from '@/features/auth/auth-mock'
import { SEED_PASSWORD, type SupportTicket, type TicketStatus } from '@/lib/mock-db'
import { DRIVER_EMAIL } from '@/test/driver-flow'
import { resetNativeMocks } from '@/test/native-mocks'
import { clearStored, renderApp, signInAs } from '@/test/render'

import { pickImages } from '@/lib/pick-images'
import * as supportApi from './support-api'
import { SupportThreadScreen } from './SupportThreadScreen'

jest.mock('@/lib/pick-images', () => ({ pickImages: jest.fn() }))

configure({ asyncUtilTimeout: 5000 })

const SUPPORTER_EMAIL = 'hotro@loadmaster.vn'
const IMAGE = 'data:image/jpeg;base64,ANH'

beforeEach(async () => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
  jest.clearAllMocks()
  await signInAs(DRIVER_EMAIL)
})

afterEach(() => jest.restoreAllMocks())

/** Yêu cầu của tài xế; `answer` là câu trả lời của đội hỗ trợ, `status` là trạng thái họ đặt sau đó. */
async function ticketOf({ images, answer, status }: { images?: string[]; answer?: string; status?: TicketStatus } = {}): Promise<SupportTicket> {
  const db = getMockDb()
  const ticket = await db.createSupportTicket({ kind: 'TECHNICAL', title: 'Không quét được mã QR', description: 'Camera đen.', ...(images === undefined ? {} : { images }) })
  if (answer !== undefined || status !== undefined) {
    await db.authenticate(SUPPORTER_EMAIL, SEED_PASSWORD)
    if (answer !== undefined) await db.replyToSupportTicket(ticket.id, answer)
    if (status !== undefined) await db.setSupportTicketStatus(ticket.id, status)
    await signInAs(DRIVER_EMAIL)
  }
  return ticket
}

const show = (ticketId: string, justSent = false) => renderApp(<SupportThreadScreen ticketId={ticketId} justSent={justSent} />, { auth: createMockAuth() })

test('nội dung yêu cầu, ảnh đính kèm, trả lời của đội hỗ trợ', async () => {
  const ticket = await ticketOf({ images: [IMAGE], answer: 'Anh thử lau ống kính giúp em.' })
  await show(ticket.id)
  expect(await screen.findByText('Không quét được mã QR')).toBeOnTheScreen()
  expect(screen.getByText('Camera đen.')).toBeOnTheScreen()
  expect(screen.getByText('Đang xử lý')).toBeOnTheScreen()
  expect(screen.getByText('Tạ Thị Ngọc Ánh · Hỗ trợ khách hàng')).toBeOnTheScreen()
  expect(screen.getByText('Anh thử lau ống kính giúp em.')).toBeOnTheScreen()

  // Ảnh mở cỡ lớn, đóng được
  await fireEvent.press(screen.getByRole('button', { name: 'Xem ảnh 1 cỡ lớn' }))
  expect(await screen.findByLabelText('Ảnh đính kèm 1')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Đóng' }))
  await waitFor(() => expect(screen.queryByLabelText('Ảnh đính kèm 1')).toBeNull())
})

test('vừa gửi xong thì nói đã gửi kèm mã; chưa có trả lời thì nói vậy', async () => {
  const ticket = await ticketOf()
  await show(ticket.id, true)
  expect(await screen.findByText(`Đã gửi yêu cầu hỗ trợ ${ticket.id}`)).toBeOnTheScreen()
  expect(screen.getByText('Chưa có trả lời.')).toBeOnTheScreen()
})

test('mở lại sau không còn câu đã gửi', async () => {
  const ticket = await ticketOf()
  await show(ticket.id)
  await screen.findByText('Camera đen.')
  expect(screen.queryByText(/Đã gửi yêu cầu/)).toBeNull()
})

test('trả lời kèm ảnh: hiện trong trao đổi, ô trả lời trống lại', async () => {
  const ticket = await ticketOf({ answer: 'Anh gửi ảnh giúp em.' })
  await show(ticket.id)
  await fireEvent.changeText(await screen.findByLabelText('Trả lời'), 'Đây ạ.')
  jest.mocked(pickImages).mockResolvedValueOnce([IMAGE])
  await fireEvent.press(screen.getByRole('button', { name: 'Chọn ảnh' }))
  await screen.findByText('1/5 ảnh')
  await fireEvent.press(screen.getByRole('button', { name: 'Gửi trả lời' }))

  expect(await screen.findByText('Đây ạ.')).toBeOnTheScreen()
  await waitFor(() => expect(screen.getByLabelText('Trả lời')).toHaveProp('value', ''))
  expect(screen.getByText('0/5 ảnh')).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Xem ảnh 1 cỡ lớn' })).toBeOnTheScreen()
  const [saved] = await getMockDb().listSupportTickets()
  expect(saved?.replies.at(-1)).toMatchObject({ authorRole: 'driver', text: 'Đây ạ.', images: [IMAGE] })
})

test('trả lời trống thì báo ở ô; nguồn từ chối thì báo lỗi, giữ chữ đang viết', async () => {
  const ticket = await ticketOf()
  await show(ticket.id)
  await fireEvent.press(await screen.findByRole('button', { name: 'Gửi trả lời' }))
  expect(await screen.findByText('Nhập nội dung trả lời')).toBeOnTheScreen()

  jest.spyOn(supportApi, 'replyToSupportTicket').mockRejectedValue(new Error('hỏng'))
  await fireEvent.changeText(screen.getByLabelText('Trả lời'), 'Em thử rồi.')
  await fireEvent.press(screen.getByRole('button', { name: 'Gửi trả lời' }))
  expect(await screen.findByText('Có lỗi xảy ra. Thử lại sau.')).toBeOnTheScreen()
  expect(screen.getByLabelText('Trả lời')).toHaveProp('value', 'Em thử rồi.')
})

test('yêu cầu đã đóng chỉ đọc, nói vì sao', async () => {
  const ticket = await ticketOf({ status: 'CLOSED' })
  await show(ticket.id)
  expect(await screen.findByText('Phiếu hỗ trợ đã đóng (chỉ đọc) — vui lòng tạo yêu cầu mới nếu cần hỗ trợ thêm.')).toBeOnTheScreen()
  expect(screen.queryByLabelText('Trả lời')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Gửi trả lời' })).toBeNull()
})

test('ghi chú của đội hỗ trợ và người đang xử lý (nguồn máy chủ)', async () => {
  const ticket = await ticketOf()
  jest.spyOn(supportApi, 'fetchSupportTicket').mockResolvedValue({
    ...ticket,
    code: 'TCK-20261130-0003',
    status: 'IN_PROGRESS',
    assignedToName: 'Ngọc Ánh',
    resolutionNote: 'Đã cấp lại nhãn.',
  })
  await show(ticket.id)
  expect(await screen.findByText('TCK-20261130-0003')).toBeOnTheScreen()
  expect(screen.getByText('Đang xử lý bởi: Ngọc Ánh')).toBeOnTheScreen()
  expect(screen.getByText('Phản hồi của đội hỗ trợ')).toBeOnTheScreen()
  expect(screen.getByText('Đã cấp lại nhãn.')).toBeOnTheScreen()
})

test('không tìm thấy yêu cầu thì báo lỗi, thử lại được', async () => {
  await show('TKT-999')
  expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeOnTheScreen()
})
