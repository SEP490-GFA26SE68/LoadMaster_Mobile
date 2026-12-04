/** Bằng chứng giao hàng (ảnh, chữ ký, tên người nhận): tài xế lưu ở màn điểm giao, văn phòng xem ở Chi tiết chuyến. */
export const proof = {
  open: 'Ảnh và chữ ký',
  sheet: {
    title: 'Bằng chứng giao hàng tại điểm {number}',
    description: 'Chụp hàng đã giao và cho người nhận ký. Không bắt buộc.',
    replaces: 'Lưu lần nữa sẽ thay toàn bộ ảnh và chữ ký đã lưu của điểm này.',
    cancel: 'Huỷ',
    save: 'Lưu',
  },
  photos: {
    title: 'Ảnh giao hàng',
    count: '{count}/{max} ảnh',
    take: 'Chụp ảnh',
    choose: 'Chọn từ thư viện',
    remove: 'Xoá ảnh {index}',
    denied: 'LoadMaster chưa được dùng camera. Cho phép trong cài đặt của điện thoại, hoặc chọn ảnh từ thư viện.',
    failed: 'Không đọc được ảnh. Vui lòng thử lại.',
  },
  signature: {
    title: 'Chữ ký người nhận',
    pad: 'Ô ký của người nhận',
    hint: 'Ký bằng ngón tay vào đây',
    signed: 'Đã ký',
    unsigned: 'Chưa ký',
    again: 'Ký lại',
  },
  recipient: 'Tên người nhận',
  /** Dòng dưới nút sau khi lưu: các phần nối bằng " · ". */
  saved: 'Đã lưu: {summary}',
  summary: {
    photos: { one: '{count} ảnh', other: '{count} ảnh' },
    signature: 'chữ ký',
    recipient: 'người nhận {name}',
  },
  /** Tờ hỏi lại trước khi hoàn tất điểm. */
  missing: 'Chưa có ảnh hay chữ ký của người nhận — vẫn hoàn tất được.',
  /** Thẻ ở Chi tiết chuyến của điều phối viên, quản lý công ty. */
  card: {
    title: 'Bằng chứng giao hàng',
    recipient: 'Người nhận: {name}',
    capturedBy: '{name} lưu lúc {time}',
    capturedAt: 'Lưu lúc {time}',
    photo: 'Ảnh {index} tại điểm {number}',
    signature: 'Chữ ký tại điểm {number}',
    open: 'Xem cỡ lớn: {name}',
    loading: 'Đang tải {name}',
    retry: 'Tải lại {name}',
    failed: 'Chưa tải được bằng chứng giao hàng.',
  },
} as const
