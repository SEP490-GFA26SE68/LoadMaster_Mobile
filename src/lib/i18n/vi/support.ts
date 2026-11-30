/**
 * Yêu cầu hỗ trợ của người dùng công ty (`features/support`): danh sách của mình, form gửi, cuộc trao đổi, ảnh đính kèm. Câu giống nhánh
 * `support` của bản web (không chép cả nhánh: phần của đội hỗ trợ không có trên app).
 */
export const support = {
  kinds: { TECHNICAL: 'Kỹ thuật', BILLING: 'Thanh toán', TRIAL_ACCOUNT_UNLOCK: 'Mở khóa dùng thử' },
  statuses: { OPEN: 'Mở', IN_PROGRESS: 'Đang xử lý', RESOLVED: 'Đã giải quyết', CLOSED: 'Đã đóng' },
  mine: {
    title: 'Yêu cầu hỗ trợ',
    description: 'Gửi vấn đề kỹ thuật hoặc thanh toán cho đội hỗ trợ LoadMaster và theo dõi trả lời. Bạn chỉ thấy yêu cầu do chính bạn gửi.',
    new: 'Gửi yêu cầu mới',
    emptyTitle: 'Chưa có yêu cầu nào',
    empty: 'Bạn chưa gửi yêu cầu hỗ trợ nào.',
    updated: 'Cập nhật {time}',
    open: 'Mở yêu cầu {title}',
  },
  form: {
    title: 'Gửi yêu cầu hỗ trợ',
    kind: 'Loại yêu cầu',
    subject: 'Tiêu đề',
    subjectPlaceholder: 'Ví dụ: Không quét được mã QR trên nhãn kiện',
    body: 'Mô tả',
    bodyPlaceholder: 'Nêu việc bạn đang làm, điều xảy ra và điều bạn mong đợi.',
    send: 'Gửi yêu cầu',
    errors: {
      subjectRequired: 'Nhập tiêu đề',
      subjectTooLong: 'Tiêu đề tối đa {max} ký tự',
      bodyRequired: 'Nhập mô tả',
      bodyTooLong: 'Tối đa {max} ký tự',
    },
  },
  attachments: {
    title: 'Ảnh đính kèm',
    choose: 'Chọn ảnh',
    /** Số ảnh đã chọn / số ảnh tối đa. */
    count: '{count}/{max} ảnh',
    hint: 'Chọn tối đa {max} ảnh.',
    readFailed: 'Không đọc được ảnh. Vui lòng thử lại.',
    remove: 'Xóa ảnh {index}',
    open: 'Xem ảnh {index} cỡ lớn',
    preview: 'Ảnh đính kèm {index}',
  },
  thread: {
    title: 'Trao đổi với đội hỗ trợ',
    /** Yêu cầu vừa gửi xong. */
    sent: 'Đã gửi yêu cầu hỗ trợ {id}',
    body: 'Nội dung yêu cầu',
    sentBy: 'Gửi bởi {name} lúc {time}',
    assignedTo: 'Đang xử lý bởi: {name}',
    supportNote: 'Phản hồi của đội hỗ trợ',
    replies: 'Trao đổi',
    noReplies: 'Chưa có trả lời.',
    author: '{name} · {role}',
    reply: 'Trả lời',
    replyPlaceholder: 'Viết trả lời',
    send: 'Gửi trả lời',
    closedHint: 'Phiếu hỗ trợ đã đóng (chỉ đọc) — vui lòng tạo yêu cầu mới nếu cần hỗ trợ thêm.',
    errors: { replyRequired: 'Nhập nội dung trả lời', replyTooLong: 'Tối đa {max} ký tự' },
  },
} as const
