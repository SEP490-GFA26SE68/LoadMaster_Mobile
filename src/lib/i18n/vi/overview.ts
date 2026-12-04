/**
 * Tab Tổng quan của quản lý công ty: số liệu chính của bảng điều khiển. Câu chung với bản web lấy ở nhánh `manager` (chép từ web); ở
 * đây chỉ câu mobile cần thêm, và nhãn trạng thái xe mà bản web để ở nhánh `fleet` (mobile chưa có).
 */
export const overview = {
  title: 'Tổng quan',
  emptyDescription: 'Chọn kỳ khác để xem số liệu của các chuyến có ngày chạy trong kỳ đó.',
  /** Ô của lưới lối tắt (`features/manager/shortcuts.ts`), mỗi ô mở một màn chỉ xem. */
  shortcuts: {
    requirements: 'Yêu cầu giao',
    fleet: 'Đội xe',
    warehouses: 'Kho bãi',
    packages: 'Kho kiện',
    tripClaims: 'Phiếu xin chuyến',
  },
  /** Ba trạng thái của xe ở thẻ đội xe (như `fleet.status` của web). */
  fleetStatus: {
    available: 'Sẵn sàng',
    in_use: 'Đang phục vụ chuyến',
    maintenance: 'Bảo dưỡng',
  },
  /** Một dòng của danh sách chuyến theo trạng thái: số chuyến và tỷ lệ trên tổng của kỳ. */
  statusRow: '{count} · {share}',
  statusRowA11y: '{status}: {count}, {share}',
  /** Một xe của "Khối lượng đã giao theo xe": khối lượng và tỷ lệ trên tổng đã giao của kỳ. */
  vehicleRow: '{weight} · {share}',
  vehicleRowA11y: '{vehicle}: {weight}, {share}',
  /** Dòng đọc số, hai nút và bảng số của biểu đồ lấp đầy theo ngày; chữ khác lấy ở `manager.charts.fill`. */
  fillChart: {
    previous: 'Ngày trước có số',
    next: 'Ngày sau có số',
    reading: '{percent} · {trips}',
    rowA11y: '{day}: {percent}, {trips}',
    table: 'Xem bảng số',
  },
  /** Tờ sau khi dựng báo cáo; nút mở nó là `manager.export.button`. */
  report: { ready: 'Báo cáo đã sẵn sàng', readyDescription: 'Tệp {file}.' },
  /** Tờ kỳ tuỳ chọn; nhãn hai ô ngày lấy ở `manager.period`. */
  customPeriod: {
    title: 'Kỳ tuỳ chọn',
    description: 'Số liệu tính theo ngày chạy của chuyến, gồm cả hai ngày. Kỳ dài tối đa {max} ngày.',
    submit: 'Xem kỳ này',
    errors: {
      invalid: 'Nhập ngày có thật, dạng dd/mm/yyyy.',
      reversed: 'Ngày cuối phải từ ngày đầu trở đi.',
      tooLong: 'Kỳ dài tối đa {max} ngày.',
    },
  },
} as const
