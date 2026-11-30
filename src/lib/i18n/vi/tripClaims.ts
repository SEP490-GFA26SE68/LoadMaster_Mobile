/** Phiếu xin chuyến còn chờ (`TripClaimsScreen`): quản lý công ty xem trên điện thoại, điều phối viên quyết định trên bản web. */
export const tripClaims = {
  title: 'Phiếu xin chuyến',
  loading: 'Đang tải phiếu xin chuyến',
  readOnly: 'Duyệt hoặc từ chối phiếu là việc của điều phối viên trên bản web.',
  emptyTitle: 'Chưa có phiếu xin chuyến nào đang chờ',
  emptyDescription: 'Tài xế xin nhận một chuyến đang mở thì phiếu hiện ở đây.',
  unnamedTrip: 'Chuyến chưa có tên',
  departureAt: 'Xuất phát: {time} · {date}',
  departureUnknown: 'Chưa có giờ xuất phát',
  origin: 'Kho xuất phát: {name}',
  originUnknown: 'Chưa có thông tin',
  stopCount: { one: '{count} điểm giao', other: '{count} điểm giao' },
  driver: 'Tài xế xin chuyến',
  noPhone: 'Chưa có số điện thoại',
  note: 'Lời nhắn: {note}',
  sentAt: 'Gửi lúc {time} · {date}',
  openHint: 'Mở chi tiết chuyến',
  /** Nút ở đầu tab Chuyến hàng mở màn này. */
  entry: 'Phiếu xin chuyến',
  entryPending: { one: 'Phiếu xin chuyến ({count})', other: 'Phiếu xin chuyến ({count})' },
} as const
