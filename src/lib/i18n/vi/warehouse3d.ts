/** Khung 3D kho (`Warehouse3D`, WebView chạy bản nhúng của web): công tắc 3D / 2D ở bước xếp, câu khi tự về 2D, màn xem phương án 3D. */
export const warehouse3d = {
  view3d: 'Khung 3D',
  view2d: 'Sơ đồ 2D',
  /** Tên đọc của nhóm công tắc 3D / 2D. */
  viewMode: 'Cách xem vị trí kiện',
  /** Hiện trên khung tối tới khi khung 3D vẽ xong khung hình đầu. */
  opening: 'Đang mở khung 3D…',
  /** Tên đọc của khung 3D (WebView). */
  frameLabel: 'Khung 3D vị trí kiện trong thùng xe',
  /** Một câu dưới sơ đồ 2D nói vì sao khung 3D không dùng được; lựa chọn này giữ tới hết phiên xếp. */
  fallback: {
    webgl: 'Máy này không vẽ được khung 3D nên đang dùng sơ đồ 2D.',
    contextLost: 'Khung 3D bị dừng vì máy thiếu bộ nhớ đồ hoạ nên đang dùng sơ đồ 2D.',
    scene: 'Phiên xếp thiếu số đo để dựng khung 3D nên đang dùng sơ đồ 2D.',
    error: 'Khung 3D gặp lỗi nên đang dùng sơ đồ 2D.',
    timeout: 'Khung 3D mở quá lâu nên đang dùng sơ đồ 2D.',
    load: 'Không mở được khung 3D nên đang dùng sơ đồ 2D.',
  },
  /** Màn xem phương án đã duyệt ở dạng 3D, chỉ đọc. */
  plan: {
    title: 'Phương án 3D',
    /** Nút phụ mở màn này từ thẻ chuyến và từ bước xếp. */
    open: 'Xem 3D',
    stale: 'Phương án đã lỗi thời — chờ điều phối viên tối ưu và duyệt lại.',
    pollingStopped: 'Đã ngừng tự đọc lại sau 20 phút. Bấm Làm mới để đọc lại phương án.',
    listTitle: 'Kiện trong phương án',
    unavailable: 'Không xem được khung 3D trên máy này. Danh sách kiện vẫn ở dưới.',
  },
  /** Thẻ của kiện đang chọn. */
  info: {
    code: 'Mã kiện',
    stop: 'Điểm giao',
    size: 'Kích thước',
    weight: 'Khối lượng',
    sequence: 'Thứ tự xếp',
    outcome: 'Trạng thái',
  },
} as const
