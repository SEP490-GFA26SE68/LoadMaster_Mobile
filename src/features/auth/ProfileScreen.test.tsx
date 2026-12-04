import { fireEvent, screen } from '@testing-library/react-native'

import { ApiError } from '@/data/http'
import { getMockDb, resetMockDb } from '@/data/mock-db'
import { SEED_PASSWORD } from '@/lib/mock-db'
import { router } from '@/test/native-mocks'
import { clearStored, renderApp, signInAs } from '@/test/render'

import * as accountApi from './account-api'
import type { PasswordResetApi } from './password-reset-api'
import { ProfileScreen } from './ProfileScreen'

function fakeReset(supported = true) {
  return {
    supported,
    requestCode: jest.fn(async (_email: string) => undefined),
    verifyCode: jest.fn(async (_email: string, _otp: string) => 'RST-1'),
    resetPassword: jest.fn(async (_token: string, _password: string) => undefined),
  } satisfies PasswordResetApi
}

beforeEach(() => {
  resetMockDb()
  clearStored()
})

afterEach(() => jest.restoreAllMocks())

const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }))
const type = async (label: string, text: string) => fireEvent.changeText(await screen.findByLabelText(label), text)

describe('Đổi mật khẩu bằng mã gửi email', () => {
  test('dùng ba bước Đặt lại mật khẩu, email đăng nhập điền sẵn; xong thì về màn này, vẫn đăng nhập', async () => {
    const user = await signInAs('taixe@loadmaster.vn')
    const reset = fakeReset()
    await renderApp(<ProfileScreen passwordReset={reset} />)
    await press('Đổi bằng mã gửi email')

    expect(screen.getByLabelText('Email')).toHaveDisplayValue(user.email)
    await press('Gửi mã')
    expect(reset.requestCode).toHaveBeenCalledWith(user.email)
    await type('Mã xác nhận', '123456')
    await press('Xác nhận mã')
    await type('Mật khẩu mới', 'MatKhauMoi1')
    await type('Nhập lại mật khẩu mới', 'MatKhauMoi1')
    await press('Đặt mật khẩu')

    expect(await screen.findByText('Đã đổi mật khẩu. Lần đăng nhập sau dùng mật khẩu mới.')).toBeOnTheScreen()
    expect(reset.resetPassword).toHaveBeenCalledWith('RST-1', 'MatKhauMoi1')
    expect(screen.getByText(user.email)).toBeOnTheScreen()
  })

  test('thoát giữa chừng: nút "Về thông tin cá nhân" thay "Về đăng nhập"', async () => {
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen passwordReset={fakeReset()} />)
    await press('Đổi bằng mã gửi email')
    expect(screen.queryByRole('button', { name: 'Về đăng nhập' })).toBeNull()
    await press('Về thông tin cá nhân')
    expect(await screen.findByRole('button', { name: 'Đổi bằng mã gửi email' })).toBeOnTheScreen()
  })

  test('nguồn đăng nhập không gửi được mã (kho mẫu): không có nút', async () => {
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen passwordReset={fakeReset(false)} />)
    expect(await screen.findByText('••••••••')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Đổi bằng mã gửi email' })).toBeNull()
  })
})

describe('Thông tin cá nhân và công ty', () => {
  test('hiện đủ thông tin cá nhân và công ty (chỉ xem); trạng thái công ty là chữ, không phải mã', async () => {
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen />)
    expect(await screen.findByRole('header', { name: 'Thông tin cá nhân' })).toBeOnTheScreen()
    expect(screen.getByText('Phạm Quốc Dũng')).toBeOnTheScreen()
    expect(screen.getByText('taixe@loadmaster.vn')).toBeOnTheScreen()
    expect(screen.getByText('0904 567 890')).toBeOnTheScreen()

    expect(screen.getByText('Thông tin công ty')).toBeOnTheScreen()
    expect(screen.getByText('Công ty TNHH Vận tải Long Bình')).toBeOnTheScreen()
    expect(screen.getByText('LOG-001')).toBeOnTheScreen()
    expect(screen.getByText('3600123456')).toBeOnTheScreen()
    expect(screen.getByText('ketoan@longbinh.vn')).toBeOnTheScreen()
    expect(screen.getAllByText('Chỉ xem').length).toBeGreaterThan(0)
    expect(screen.getByText('Đang hoạt động')).toBeOnTheScreen()
    expect(screen.queryByText('ACTIVE')).toBeNull()
  })

  test('nút quay lại', async () => {
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen />)
    await press('Quay lại')
    expect(router.back).toHaveBeenCalled()
  })

  test('sửa họ tên và số điện thoại', async () => {
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen />)
    await press('Chỉnh sửa')
    await type('Họ và tên', 'Phạm Quốc Dũng Mới')
    await type('Số điện thoại', '0988 888 999')
    await press('Lưu thay đổi')
    expect(await screen.findByText('Đã cập nhật thông tin cá nhân.')).toBeOnTheScreen()
    expect(screen.getByText('Phạm Quốc Dũng Mới')).toBeOnTheScreen()
    expect(screen.getByText('0988 888 999')).toBeOnTheScreen()
  })

  test('tên trống, số điện thoại sai: nói ngay dưới ô, không gửi', async () => {
    const save = jest.spyOn(getMockDb(), 'updateProfile')
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen />)
    await press('Chỉnh sửa')
    await type('Họ và tên', '  ')
    await type('Số điện thoại', 'abc')
    await press('Lưu thay đổi')
    expect(await screen.findByText('Nhập họ và tên.')).toBeOnTheScreen()
    expect(screen.getByText('Số điện thoại chưa đúng. Ví dụ: 0904 567 890.')).toBeOnTheScreen()
    expect(save).not.toHaveBeenCalled()
  })

  test('lưu hỏng: nói đúng lý do, giữ chữ đang nhập', async () => {
    jest.spyOn(accountApi, 'updateMyProfile').mockRejectedValue(new ApiError('NETWORK_ERROR'))
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen />)
    await press('Chỉnh sửa')
    await type('Họ và tên', 'Tên Mới')
    await press('Lưu thay đổi')
    expect(await screen.findByText('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')).toBeOnTheScreen()
    expect(screen.getByLabelText('Họ và tên')).toHaveDisplayValue('Tên Mới')
  })

  test('Hủy bỏ chữ đang nhập', async () => {
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen />)
    await press('Chỉnh sửa')
    await type('Họ và tên', 'Tên Mới')
    await press('Hủy')
    expect(await screen.findByText('Phạm Quốc Dũng')).toBeOnTheScreen()
    await press('Chỉnh sửa')
    expect(await screen.findByLabelText('Họ và tên')).toHaveDisplayValue('Phạm Quốc Dũng')
  })
})

describe('Đổi mật khẩu trực tiếp', () => {
  async function openForm() {
    await signInAs('taixe@loadmaster.vn')
    await renderApp(<ProfileScreen />)
    // Ban đầu mật khẩu ẩn dưới dạng dấu chấm, chỉ hiện form khi bấm "Thay đổi mật khẩu"
    expect(await screen.findByText('••••••••')).toBeOnTheScreen()
    await press('Thay đổi mật khẩu')
  }

  async function fill(current: string, next: string, confirm = next) {
    await type('Mật khẩu hiện tại', current)
    await type('Mật khẩu mới', next)
    await type('Xác nhận mật khẩu mới', confirm)
    await press('Cập nhật mật khẩu')
  }

  test('thành công', async () => {
    await openForm()
    await fill(SEED_PASSWORD, 'MatKhauMoi123')
    expect(await screen.findByText('Đã đổi mật khẩu. Lần đăng nhập sau dùng mật khẩu mới.')).toBeOnTheScreen()
    expect(screen.getByText('••••••••')).toBeOnTheScreen()
  })

  test('thiếu ô, quá ngắn, nhập lại không khớp: nói dưới đúng ô', async () => {
    await openForm()
    await fill('', 'ngan')
    expect(await screen.findByText('Nhập mật khẩu hiện tại.')).toBeOnTheScreen()
    expect(screen.getByText('Mật khẩu mới phải có ít nhất 8 ký tự.')).toBeOnTheScreen()
    await fill(SEED_PASSWORD, 'MatKhauMoi123', 'khac')
    expect(await screen.findByText('Mật khẩu xác nhận không khớp.')).toBeOnTheScreen()
  })

  test('sai mật khẩu hiện tại: nói đúng là mật khẩu hiện tại sai', async () => {
    await openForm()
    await fill('sai-mat-khau', 'MatKhauMoi123')
    expect(await screen.findByText('Mật khẩu hiện tại không đúng.')).toBeOnTheScreen()
  })

  test('mất mạng: nói mất mạng, không đổ cho mật khẩu', async () => {
    jest.spyOn(accountApi, 'changeMyPassword').mockRejectedValue(new ApiError('NETWORK_ERROR'))
    await openForm()
    await fill(SEED_PASSWORD, 'MatKhauMoi123')
    expect(await screen.findByText('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')).toBeOnTheScreen()
    expect(screen.queryByText(/kiểm tra lại mật khẩu hiện tại/)).toBeNull()
  })
})
