/** Khách gửi hàng của nhân viên kho (chỉ xem). */
export const warehouseCustomers = {
  title: 'Khách gửi hàng',
  description: 'Theo dõi tiến độ tiếp nhận kiện theo từng yêu cầu giao.',
  loading: 'Đang tải khách gửi hàng',
  empty: 'Chưa có khách hàng nào có yêu cầu giao.',
  emptyDescription: 'Khách của yêu cầu giao mới sẽ hiện ở đây.',
  unknownCustomer: 'Chưa có tên khách hàng',
  requirementCount: { one: '{count} yêu cầu giao', other: '{count} yêu cầu giao' },
  requirement: 'Yêu cầu giao #{id}',
  destination: 'Điểm giao: {address}',
  packageCount: '{received} / {expected} kiện',
  receivedCount: { one: 'Đã nhận {count} kiện', other: 'Đã nhận {count} kiện' },
  remaining: { one: 'Còn {count} kiện dự kiến', other: 'Còn {count} kiện dự kiến' },
  complete: 'Đã nhận đủ số kiện dự kiến',
  exceeded: { one: 'Vượt dự kiến {count} kiện', other: 'Vượt dự kiến {count} kiện' },
  noExpected: 'Không có số kiện dự kiến',
  /** Tên thanh tiến độ cho trình đọc màn hình. */
  progress: '{name}: tiến độ nhận kiện',
  status: {
    PENDING: 'Chờ tiếp nhận',
    ASSIGNED: 'Đã gán chuyến',
    IN_TRIP: 'Đang vận chuyển',
    DELIVERED: 'Đã giao',
    PARTIAL: 'Giao thiếu',
  },
} as const
