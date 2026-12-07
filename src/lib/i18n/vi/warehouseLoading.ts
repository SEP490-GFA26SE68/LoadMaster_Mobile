/** Bước Xếp hàng của phiên kho (`LoadingStepView`): câu chỉ mobile cần, ngoài nhánh `warehouse` chép từ web — chú giải của sơ đồ thùng. */
export const warehouseLoading = {
  /** Chú giải của sơ đồ thùng nhìn từ trên (bản điện thoại thay khung 3D của web). Cả sơ đồ ẩn với trình đọc màn hình: thẻ đã nói bằng chữ. */
  sketch: { current: 'Kiện đang xếp', loaded: 'Đã lên xe', obstacle: 'Vật cản' },
  /** Nút phụ cạnh "Đối chiếu kiện": quét hoặc gõ một mã để xếp hết kiện còn lại của điểm đang xếp. */
  scanStop: 'Xếp cả điểm',
  scanStopTitle: 'Xếp hết kiện của điểm {stop}',
  scanStopDescription: 'Quét hoặc gõ mã một nhãn của điểm {stop} để xếp hết kiện còn lại của điểm đó lên xe. Bước hiện tại cần kiện {id} · {name}.',
} as const
