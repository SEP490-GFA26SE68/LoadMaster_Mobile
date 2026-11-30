/** Phương án 3D của một chuyến (`TripPlanScreen`), chỉ đọc. Chữ chung với màn xem phương án của kho ở nhánh `warehouse3d`. */
export const tripPlan = {
  /** Nút ở Chi tiết chuyến. */
  open: 'Phương án 3D',
  loading: 'Đang tải phương án',
  empty: {
    title: 'Chuyến chưa có phương án đã duyệt',
    description: 'Điều phối viên duyệt phương án xếp hàng xong thì xem được ở đây.',
  },
  noVehicle: 'Không đọc được thông số xe của phương án nên không vẽ được khung 3D. Danh sách kiện vẫn ở dưới.',
  changed: 'Phương án đã thay đổi nên đã bỏ kiện đang chọn.',
} as const
