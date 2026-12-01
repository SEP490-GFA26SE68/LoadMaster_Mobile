/** Hàng chờ ghi của tài xế lúc mất mạng: việc ở điểm giao nằm trên máy rồi tự gửi khi có mạng lại. */
export const driverOffline = {
  /** Màn đang vẽ bản đọc gần nhất. */
  savedAt: 'Dữ liệu đọc lúc {time}. Có mạng lại màn sẽ tự cập nhật.',
  /** Dải dưới dải "Mất kết nối"; bấm mở tờ liệt kê. */
  notice: {
    waiting: { one: '{count} việc chờ gửi lên máy chủ', other: '{count} việc chờ gửi lên máy chủ' },
    failed: { one: 'Máy chủ từ chối {count} việc ghi lúc mất mạng', other: 'Máy chủ từ chối {count} việc ghi lúc mất mạng' },
    open: 'Xem việc chờ gửi',
  },
  sheet: {
    title: 'Việc chờ gửi',
    description: 'Việc ghi ở điểm giao lúc mất mạng nằm trên máy này và tự gửi theo đúng thứ tự khi có mạng lại.',
    held: 'Việc bị từ chối giữ lại mọi việc sau nó của cùng chuyến. Gửi lại, hoặc bỏ việc đó để gửi tiếp.',
    close: 'Đóng',
    empty: 'Đã gửi hết.',
  },
  item: {
    where: 'Điểm {number} · {name} · {time}',
    waiting: 'Chờ gửi',
    failed: 'Bị từ chối: {reason}',
    retry: 'Gửi lại',
    drop: 'Bỏ việc này',
    dropAsk: 'Bỏ thì việc này không được ghi lên máy chủ.',
    dropCancel: 'Giữ lại',
    dropConfirm: 'Bỏ hẳn',
  },
  commands: {
    arrive: 'Đã đến điểm {number}',
    unload: 'Dỡ kiện {label}',
    manual: 'Xác nhận tay kiện {label}',
    issue: 'Báo sự cố kiện {label}: {kind}',
    proof: 'Ảnh và chữ ký của người nhận',
    complete: 'Hoàn tất điểm {number}',
  },
  /** Dòng của kiện có việc chờ gửi, dòng dưới nút "Ảnh và chữ ký". */
  itemQueued: 'Chờ gửi lên máy chủ',
  proofQueued: 'Đã lưu trên máy, chờ gửi lên máy chủ.',
  /** Đã hoàn tất điểm lúc mất mạng: điểm kế tiếp chỉ máy chủ biết. */
  queuedStop: {
    title: 'Đã ghi hoàn tất điểm',
    description: 'Hoàn tất điểm {name} đã được ghi trên máy. Có mạng lại app sẽ gửi đi và mở điểm kế tiếp.',
  },
} as const
