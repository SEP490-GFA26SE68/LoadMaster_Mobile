import { fireEvent, screen, waitFor } from '@testing-library/react-native'

import { memoryFiles } from '@/data/device-files'
import { resetMockDb } from '@/data/mock-db'
import { createOutbox } from '@/features/driver/offline/outbox'
import { createReadCopies } from '@/features/driver/offline/read-copies'
import { router } from '@/test/native-mocks'
import { clearStored, renderApp, signInAs } from '@/test/render'

import { AccountScreen } from './AccountScreen'

const mockFiles = memoryFiles()

jest.mock('@/data/device-files', () => ({
  ...jest.requireActual<typeof import('@/data/device-files')>('@/data/device-files'),
  deviceFiles: () => mockFiles,
}))

beforeEach(() => {
  resetMockDb()
  clearStored()
})

const button = (name: string | RegExp) => screen.findByRole('button', { name })

test('ai đang dùng máy, và lối vào từng trang', async () => {
  await signInAs('taixe@loadmaster.vn')
  await renderApp(<AccountScreen />)
  expect(await screen.findByText('Phạm Quốc Dũng')).toBeOnTheScreen()
  expect(screen.getByText('Tài xế')).toBeOnTheScreen()
  expect(screen.getByText('Đang hoạt động')).toBeOnTheScreen()

  await fireEvent.press(await button(/^Thông tin cá nhân/))
  expect(router.push).toHaveBeenLastCalledWith('/profile')
  await fireEvent.press(await button(/^Cài đặt/))
  expect(router.push).toHaveBeenLastCalledWith('/settings')
  await fireEvent.press(await button('Yêu cầu hỗ trợ'))
  expect(router.push).toHaveBeenLastCalledWith('/support')
})

test('đăng xuất hỏi lại trước; "Ở lại" giữ phiên', async () => {
  await signInAs('taixe@loadmaster.vn')
  await renderApp(<AccountScreen />)
  await fireEvent.press(await button('Đăng xuất'))
  expect(await screen.findByText('Đăng xuất khỏi LoadMaster?')).toBeOnTheScreen()
  await fireEvent.press(await button('Ở lại'))
  await waitFor(() => expect(screen.queryByText('Đăng xuất khỏi LoadMaster?')).toBeNull())
  expect(screen.getByText('Phạm Quốc Dũng')).toBeOnTheScreen()

  await fireEvent.press(await button('Đăng xuất'))
  await screen.findByText('Đăng xuất khỏi LoadMaster?')
  await fireEvent.press(screen.getAllByRole('button', { name: 'Đăng xuất' }).at(-1)!)
  await waitFor(() => expect(screen.queryByText('Phạm Quốc Dũng')).toBeNull())
})

test('đăng xuất: bỏ dữ liệu đã giữ để xem lúc mất mạng, giữ việc chờ gửi', async () => {
  const userId = () => '15'
  const copies = createReadCopies({ files: mockFiles, userId, online: () => true, now: () => 0, enabled: () => true })
  copies.put('trips', ['TRIP-0041'])
  createOutbox({ files: mockFiles, userId }).add({
    id: 'a'.repeat(16),
    tripId: '41',
    stop: { number: 2, ref: '902' },
    stopName: 'Biên Hoà',
    occurredAt: '2026-10-16T02:20:00.000Z',
    command: { kind: 'arrive' },
  })

  await signInAs('taixe@loadmaster.vn')
  await renderApp(<AccountScreen />)
  await fireEvent.press(await button('Đăng xuất'))
  await screen.findByText('Đăng xuất khỏi LoadMaster?')
  await fireEvent.press(screen.getAllByRole('button', { name: 'Đăng xuất' }).at(-1)!)
  await waitFor(() => expect(copies.peek('trips')).toBeUndefined())
  expect(createOutbox({ files: mockFiles, userId }).list()).toHaveLength(1)
})

test('vai trò chỉ dùng bản web: màn nói rõ', async () => {
  await signInAs('quantri@loadmaster.vn')
  await renderApp(<AccountScreen />)
  expect(await screen.findByText(/bản web/)).toBeOnTheScreen()
  // Quản trị hệ thống không gửi yêu cầu hỗ trợ
  expect(screen.queryByRole('button', { name: 'Yêu cầu hỗ trợ' })).toBeNull()
})
