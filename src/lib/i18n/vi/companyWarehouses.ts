/** Kho bãi của quản lý công ty (chỉ xem). */
export const companyWarehouses = {
  title: 'Kho bãi',
  loading: 'Đang tải kho bãi',
  default: 'Kho mặc định',
  active: 'Đang hoạt động',
  inactive: 'Ngừng hoạt động',
  noLocation: 'Kho chưa có toạ độ nên chưa chỉ đường được.',
  directions: 'Chỉ đường',
  directionsTo: 'Chỉ đường tới {name}',
  directionsHint: 'Mở Google Maps',
  emptyTitle: 'Công ty chưa đăng ký kho nào',
  emptyDescription: 'Kho thêm ở bản web sẽ hiện ở đây.',
  staff: {
    title: 'Nhân viên được gán',
    loading: 'Đang đọc phân công…',
    retry: 'Thử lại: nhân viên của {name}',
    empty: 'Chưa có nhân viên nào được gán ở kho này.',
    inactive: 'Tài khoản không hoạt động',
  },
} as const
