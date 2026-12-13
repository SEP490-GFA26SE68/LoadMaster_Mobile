/**
 * Bước Soạn hàng của phiên kho (`StagingStepView`): câu chỉ mobile cần, ngoài nhánh `warehouse` chép từ web — tên đọc được của nút báo
 * thiếu trên từng dòng kiện.
 */
export const warehouseStaging = {
  /**
   * Tên đọc được của nút "Báo thiếu" trên một dòng kiện: chữ trên nút không nói là kiện nào. Ở mọi ngôn ngữ tên bắt đầu bằng đúng chữ trên
   * nút, để người điều khiển bằng giọng nói gọi được nút bằng chữ mình thấy.
   */
  reportShortageFor: 'Báo thiếu {id}',
  /** Nút phụ cạnh "Đối chiếu kiện": quét hoặc gõ một mã để soạn hết kiện còn lại của cùng điểm giao. */
  scanStop: 'Soạn cả điểm',
  scanStopTitle: 'Soạn hết kiện của một điểm',
  scanStopDescription: 'Quét hoặc gõ mã một nhãn của điểm giao để soạn hết kiện còn lại của điểm đó. Đã soạn {done} / {total} kiện.',
  stopStaged: 'Đã soạn {count} kiện của điểm {stop}. Còn {leftover} kiện chưa soạn ở điểm khác.',
  stopStagedDone: 'Đã soạn hết {count} kiện của điểm {stop} — hết hàng chưa soạn.',
  stopAlreadyDone: 'Điểm {stop} đã soạn đủ. Còn {leftover} kiện chưa soạn ở điểm khác.',
  missingLabel: 'Kiện {id} chưa có mã hệ thống hoặc QR để đối chiếu hộ. Chưa ghi hết điểm.',
} as const
