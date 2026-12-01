/** Trang Cài đặt: ngôn ngữ, giao diện sáng / tối, quyền app đang có trên máy, trang pháp lý ở bản web, phiên bản (khoá ứng dụng ở nhánh `appLock`); nguồn dữ liệu chỉ ở bản phát triển. */
export const settings = {
  title: 'Cài đặt',
  theme: {
    title: 'Giao diện',
    options: { light: 'Sáng', dark: 'Tối', system: 'Theo máy' },
  },
  permissions: {
    title: 'Quyền của máy',
    camera: 'Camera',
    cameraUse: 'Quét mã QR trên nhãn kiện',
    location: 'Vị trí',
    locationUse: 'Gửi vị trí xe khi chuyến đang chạy, kể cả khi khoá màn hình',
    granted: 'Đã cho phép',
    denied: 'Chưa cho phép',
    openSettings: 'Mở cài đặt của máy',
  },
  scan: {
    title: 'Quét mã',
    vibrate: 'Rung khi quét mã',
    note: 'Một nhịp khi đúng kiện, hai nhịp khi không ghi được.',
  },
  help: {
    title: 'Pháp lý và trợ giúp',
    privacy: 'Chính sách bảo mật',
    terms: 'Điều khoản sử dụng',
    faq: 'Hỏi đáp',
    opensBrowser: 'Mở trong trình duyệt',
    openFailed: 'Không mở được trang này trên máy.',
  },
  version: 'Phiên bản',
  dataSource: {
    title: 'Nguồn dữ liệu',
    mock: 'Dữ liệu mẫu trong máy. App chưa nối máy chủ: việc làm ở đây không hiện trên bản web hay máy khác.',
    http: 'Máy chủ {url}',
    mixed: 'Máy chủ {url} cho: {features}. Phần còn lại dùng dữ liệu mẫu trong máy.',
  },
} as const
