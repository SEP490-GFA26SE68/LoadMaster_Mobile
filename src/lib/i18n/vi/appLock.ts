/** Khoá ứng dụng: thẻ ở trang Cài đặt và màn khoá khi mở app. */
export const appLock = {
  title: 'Khoá ứng dụng',
  toggle: 'Mở khoá bằng vân tay, khuôn mặt hoặc mã của máy',
  hint: 'Hỏi lại khi mở ứng dụng, hoặc khi quay lại sau {minutes} phút.',
  noDeviceLock: 'Máy chưa đặt khoá màn hình. Đặt vân tay, khuôn mặt hoặc mã PIN trong cài đặt của máy rồi bật lại.',
  failed: 'Máy không xác nhận được bạn. Thử lại.',
  notSaved: 'Máy không lưu được lựa chọn này. Thử lại.',
  /** Câu trong hộp hỏi của máy. */
  prompt: { unlock: 'Mở khoá LoadMaster', confirm: 'Xác nhận là bạn', cancel: 'Huỷ' },
  lock: {
    title: 'Ứng dụng đang khoá',
    signedInAs: 'Đang đăng nhập',
    unlock: 'Mở khoá',
    failed: 'Máy không xác nhận được bạn. Thử lại, hoặc đăng xuất rồi đăng nhập bằng mật khẩu.',
    unavailable: 'Máy không còn khoá màn hình để xác nhận. Đăng xuất rồi đăng nhập bằng mật khẩu.',
  },
} as const
