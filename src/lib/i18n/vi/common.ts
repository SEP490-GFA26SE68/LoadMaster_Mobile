/**
 * Chữ dùng ở nhiều màn: trạng thái tải, lỗi, nút chung, và nhãn của mã nghiệp vụ dùng ở nhiều màn (loại sự cố, mức hạn, cách đối
 * chiếu…) — khai một lần, key trùng mã của kho, câu giống bản web (nhánh `common` của web).
 */
export const common = {
  loading: 'Đang tải…',
  retry: 'Thử lại',
  loadFailed: 'Không tải được dữ liệu',
  back: 'Quay lại',
  close: 'Đóng',
  dismiss: 'Ẩn thông báo',
  /** Máy mất mạng khi feature của màn đọc ghi backend (`OfflineGate`): dải dưới tiêu đề và lý do của nút ghi đang mờ. */
  offline: {
    banner: 'Mất kết nối. Màn đang hiện dữ liệu đã tải; thao tác ghi tạm khoá tới khi có mạng lại.',
    /** Màn có hàng chờ ghi trên máy (điểm giao của tài xế). */
    queueBanner: 'Mất kết nối. Việc bạn ghi ở điểm giao được giữ trên máy và tự gửi khi có mạng lại.',
    writeBlocked: 'Mất kết nối — chờ có mạng lại để ghi.',
  },
  stop: 'Điểm {number}',
  /** Hai việc của một tệp PDF (`PdfSheet`). */
  pdf: { print: 'In', share: 'Chia sẻ PDF' },
  /** Chia trang danh sách kiện của màn kho và tài xế (`components/ListPager`): 10 kiện một trang. */
  pager: {
    label: 'Chuyển trang danh sách kiện',
    status: 'Trang {page} / {pages} · kiện {from}–{to} / {total}',
    previous: 'Trang trước',
    next: 'Trang sau',
  },
  /** Danh sách cuộn tải thêm (`PagedList`) của các màn chỉ xem. */
  list: {
    all: 'Tất cả',
    loadingMore: 'Đang tải thêm',
    noMatchTitle: 'Không có kết quả khớp bộ lọc',
    noMatchDescription: 'Thử từ khoá khác, hoặc bỏ bớt bộ lọc.',
    clearFilters: 'Xoá lọc',
  },
  /** Ô chọn mở tờ danh sách (`PickerField`). */
  picker: {
    hint: 'Mở danh sách để chọn',
    search: 'Tìm trong danh sách',
    more: 'Đang hiện {shown} trong {total}. Gõ để tìm thêm.',
    noMatch: 'Không có mục nào khớp.',
  },
  /** Liên từ nối hai phần tử cuối của danh sách khi máy không có `Intl.ListFormat` (Hermes): "A, B và C" (`lib/format.ts`). */
  listAnd: 'và',
  /** Loại sự cố giao của một kiện (`DeliveryIssueKind`). */
  deliveryIssueKinds: { damaged: 'Hàng hỏng', missing: 'Thiếu hàng', refused: 'Khách từ chối', other: 'Khác' },
  /** Loại sự cố cấp chuyến (`TripExceptionType`). */
  tripExceptionTypes: { TRAFFIC: 'Tắc đường', ACCIDENT: 'Tai nạn', ROAD_CONSTRUCTION: 'Công trình trên đường', VEHICLE_BREAKDOWN: 'Hỏng xe', OTHER: 'Khác' },
  /** Mức hạn của điểm giao theo giờ đến dự kiến (`DeadlineStatus`). */
  deadlineStatuses: { OK: 'Kịp hạn', AT_RISK: 'Sát hạn', MISSED: 'Trễ hạn dự kiến' },
  /** Giờ đến thật so với hạn giao của điểm. */
  arrivalStatuses: { onTime: 'Đến kịp hạn', late: 'Đến trễ hạn' },
  /** Ba mức đối chiếu kiện (`VerifyMethod`). */
  verifyMethods: { QR: 'Quét QR', CODE: 'Gõ mã', MANUAL: 'Xác nhận tay' },
  /** Lý do xác nhận tay (`ManualConfirmReason`). */
  manualConfirmReasons: { LABEL_DAMAGED: 'Nhãn rách / mất', QR_UNREADABLE: 'QR không đọc được', OTHER: 'Khác' },
  /** Loại hàng của kiện (`HandlingClass`): thẻ kiện của kho, tra cứu kiện. */
  handlingClasses: { STANDARD: 'Thường', FRAGILE: 'Dễ vỡ', REFRIGERATED: 'Hàng lạnh', HAZARDOUS: 'Nguy hiểm', HIGH_VALUE: 'Giá trị cao' },
  /** Trạng thái kiện của kho kiện (`PackageStatus`), key trùng mã của kho. */
  packageStatuses: {
    IMPORTED: 'Đã nhập',
    ASSIGNED: 'Đã gán chuyến',
    STAGED: 'Đã soạn',
    LOADED: 'Đã xếp',
    IN_TRANSIT: 'Đang vận chuyển',
    DELIVERED: 'Đã giao',
    RETURNED: 'Hoàn trả',
  },
  /** Cờ kiện (`PackageFlag`). */
  packageFlags: { NOT_FOUND: 'Không tìm thấy', DAMAGED: 'Hư hỏng' },
  /** Loại vật cản trong thùng (`ObstacleType`; nhánh `viewer.obstacles.types` của web): vật cản gần kiện đang xếp. */
  obstacleTypes: { WHEEL_ARCH: 'Hốc bánh xe', COOLING_UNIT: 'Dàn lạnh', PARTITION: 'Vách ngăn', RESERVED_ZONE: 'Vùng dành riêng', OTHER: 'Vật cản khác' },
} as const
