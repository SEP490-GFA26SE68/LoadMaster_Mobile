import { act, fireEvent, screen } from '@testing-library/react-native'
import { AppState, Linking } from 'react-native'

import { resetMockDb } from '@/data/mock-db'
import { loadScanVibration } from '@/lib/scan-feedback'
import { resetNativeMocks, router, setCameraPermission, setLocation } from '@/test/native-mocks'
import { clearStored, renderApp, signInAs } from '@/test/render'
import { themePreference } from '@/theme/preference'
import { darkTheme, lightTheme, ThemeProvider } from '@/theme/theme'

import { SettingsScreen } from './SettingsScreen'

beforeEach(() => {
  resetMockDb()
  clearStored()
  resetNativeMocks()
})

afterEach(() => jest.restoreAllMocks())

async function open(email = 'taixe@loadmaster.vn', webUrl: string | null = 'https://web.test') {
  await signInAs(email)
  await renderApp(
    <ThemeProvider>
      <SettingsScreen webUrl={webUrl} />
    </ThemeProvider>,
  )
  expect(await screen.findByRole('header', { name: 'Cài đặt' })).toBeOnTheScreen()
}

test('đổi ngôn ngữ là cả màn đổi; nút quay lại', async () => {
  await open()
  await fireEvent.press(screen.getByRole('radio', { name: 'English' }))
  expect(await screen.findByRole('header', { name: 'Settings' })).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }))
  expect(router.back).toHaveBeenCalled()
})

test('quyền camera và vị trí kèm trạng thái; mở cài đặt của máy; quay lại app thì đọc lại', async () => {
  setCameraPermission(true)
  setLocation({ granted: false })
  const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue()
  const listeners = new Set<(state: 'active' | 'background') => void>()
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, listener: (state: 'active' | 'background') => void) => {
    listeners.add(listener)
    return { remove: () => void listeners.delete(listener) }
  }) as never)
  await open()
  expect(await screen.findByLabelText('Camera: Đã cho phép')).toBeOnTheScreen()
  expect(await screen.findByLabelText('Vị trí: Chưa cho phép')).toBeOnTheScreen()
  await fireEvent.press(screen.getByRole('button', { name: 'Mở cài đặt của máy' }))
  expect(settings).toHaveBeenCalled()

  setLocation({ granted: true })
  await act(async () => listeners.forEach((listener) => listener('active')))
  expect(await screen.findByLabelText('Vị trí: Đã cho phép')).toBeOnTheScreen()
})

test('nhân viên kho chỉ dùng camera', async () => {
  await open('kho@loadmaster.vn')
  expect(await screen.findByLabelText(/^Camera:/)).toBeOnTheScreen()
  expect(screen.queryByLabelText(/^Vị trí:/)).toBeNull()
})

test('quản lý công ty không dùng quyền nào của máy nên không có thẻ quyền', async () => {
  await open('quanly@loadmaster.vn')
  expect(screen.queryByText('Quyền của máy')).toBeNull()
})

test.each(['taixe@loadmaster.vn', 'kho@loadmaster.vn'])('%s quét nhãn nên có công tắc rung: mặc định bật, tắt rồi mở lại vẫn tắt', async (email) => {
  await open(email)
  const name = 'Rung khi quét mã'
  expect(await screen.findByRole('switch', { name })).toBeChecked()
  await fireEvent.press(screen.getByRole('switch', { name }))
  expect(await screen.findByRole('switch', { name })).not.toBeChecked()
  expect(await loadScanVibration()).toBe('off')
})

test('quản lý công ty không quét nhãn nên không có công tắc rung', async () => {
  await open('quanly@loadmaster.vn')
  await screen.findByRole('header', { name: 'Khoá ứng dụng' })
  expect(screen.queryByRole('switch', { name: 'Rung khi quét mã' })).toBeNull()
})

test('khoá ứng dụng có ở mọi vai trò', async () => {
  await open('quanly@loadmaster.vn')
  expect(await screen.findByRole('header', { name: 'Khoá ứng dụng' })).toBeOnTheScreen()
  await screen.findByText('Hỏi lại khi mở ứng dụng, hoặc khi quay lại sau 5 phút.')
})

test('trang pháp lý và hỏi đáp mở ở bản web theo ngôn ngữ đang chọn', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never)
  await open()
  await fireEvent.press(screen.getByRole('link', { name: 'Chính sách bảo mật' }))
  expect(openURL).toHaveBeenLastCalledWith('https://web.test/chinh-sach-bao-mat?lang=vi')
  await fireEvent.press(screen.getByRole('link', { name: 'Điều khoản sử dụng' }))
  expect(openURL).toHaveBeenLastCalledWith('https://web.test/dieu-khoan-su-dung?lang=vi')
  await fireEvent.press(screen.getByRole('link', { name: 'Hỏi đáp' }))
  expect(openURL).toHaveBeenLastCalledWith('https://web.test/gioi-thieu?lang=vi#hoi-dap')
})

test('máy không mở được trình duyệt: nói ngay trên thẻ', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'))
  await open()
  await fireEvent.press(screen.getByRole('link', { name: 'Chính sách bảo mật' }))
  expect(await screen.findByText('Không mở được trang này trên máy.')).toBeOnTheScreen()
})

test('chưa khai địa chỉ web: không có liên kết nào', async () => {
  await open('taixe@loadmaster.vn', null)
  expect(screen.queryByRole('link')).toBeNull()
})

test('phiên bản app', async () => {
  await open()
  expect(screen.getByText('Phiên bản')).toBeOnTheScreen()
  expect(screen.getByText('0.1.0')).toBeOnTheScreen()
})

test('nguồn dữ liệu chỉ ở bản phát triển', async () => {
  await open()
  expect(screen.getByText('Nguồn dữ liệu')).toBeOnTheScreen()
})

test('bản phát hành không hiện nguồn dữ liệu', async () => {
  jest.replaceProperty(globalThis as unknown as { __DEV__: boolean }, '__DEV__', false)
  await open()
  expect(screen.queryByText('Nguồn dữ liệu')).toBeNull()
})

test.each(['taixe@loadmaster.vn', 'kho@loadmaster.vn', 'quanly@loadmaster.vn'])('%s chọn giao diện: mặc định Sáng, đổi là cả màn đổi màu và nhớ ở máy', async (email) => {
  await open(email)
  expect(await screen.findByRole('radio', { name: 'Sáng' })).toBeChecked()
  expect(screen.getByText('Phiên bản')).toHaveStyle({ color: lightTheme.colors.text2 })

  await fireEvent.press(screen.getByRole('radio', { name: 'Tối' }))
  expect(await screen.findByRole('radio', { name: 'Tối' })).toBeChecked()
  expect(screen.getByRole('radio', { name: 'Sáng' })).not.toBeChecked()
  expect(screen.getByText('Phiên bản')).toHaveStyle({ color: darkTheme.colors.text2 })
  expect(await themePreference.load()).toBe('dark')

  await fireEvent.press(screen.getByRole('radio', { name: 'Theo máy' }))
  expect(await screen.findByRole('radio', { name: 'Theo máy' })).toBeChecked()
  expect(await themePreference.load()).toBe('system')
})
