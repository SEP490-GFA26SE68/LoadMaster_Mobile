/**
 * Khối "Thứ tự điểm giao" của Chi tiết chuyến trên app (điều phối viên, quản lý công ty chỉ xem): ba cách chọn thứ tự, chốt, lý do chưa có
 * tuyến; và hộp đặt thứ tự cũ cạnh thứ tự mới, dùng cả khi duyệt đề xuất tuyến. Cùng chữ với nhánh `stopOrder` của bản web, khác ở chỗ app
 * không kéo thả (chỉ nút mũi tên) và không có màn sửa toạ độ hay sửa chuyến (việc đó làm ở bản web).
 */
export const stopOrder = {
  title: 'Thứ tự điểm giao',
  status: { open: 'Chưa chốt', unsaved: 'Chưa lưu', confirmed: 'Đã chốt' },
  intro: 'Chọn một trong ba cách rồi chốt thứ tự. Chốt xong là tối ưu xếp hàng được.',
  waysLabel: 'Ba cách chọn thứ tự điểm giao',
  current: 'Đang chọn',
  ways: {
    keep: { title: 'Giữ thứ tự đã nhập', body: 'Xe giao lần lượt theo thứ tự điểm đã nhập.' },
    arrange: { title: 'Tự sắp lại', body: 'Dùng nút mũi tên ở từng điểm để đưa điểm lên trước hoặc ra sau.' },
    optimize: { title: 'Tối ưu tuyến (tuỳ chọn)', body: 'Nhờ hệ thống tìm thứ tự, kèm quãng đường và giờ đến dự kiến.' },
  },
  confirm: 'Chốt thứ tự',
  reset: 'Trả về thứ tự cũ',
  recalculate: 'Tính lại giờ đến',
  /** Đang sắp mà chưa chốt: câu cạnh hai nút. */
  unsaved: 'Thứ tự mới chưa lưu. Bấm "Chốt thứ tự" để lưu, hoặc trả về thứ tự cũ.',
  edit: 'Muốn đổi thứ tự: dùng nút mũi tên ở từng điểm, rồi chốt lại.',
  noStops: 'Chuyến chưa có điểm giao. Đưa yêu cầu giao vào chuyến rồi chốt thứ tự.',
  viewOpen: 'Điều phối viên chưa chốt thứ tự giao của chuyến này.',
  moveEarlier: 'Đưa {name} lên trước',
  moveLater: 'Đưa {name} ra sau',
  moved: 'Đã đưa {name} tới điểm {number} trên {total}. Thứ tự mới chưa lưu.',
  was: 'trước là điểm {number}',
  /** Tên truy cập của một điểm khi nguồn không cho số kiện và khối lượng. */
  stop: 'Điểm {number} trên {total}: {name}',
  done: { one: 'Đã chốt thứ tự {count} điểm giao', other: 'Đã chốt thứ tự {count} điểm giao' },
  plansStale: 'Phương án xếp hàng cũ đã lỗi thời. Tối ưu xếp hàng lại rồi duyệt lại.',
  recalculated: 'Đã tính lại giờ đến dự kiến',
  stillNoRoute: 'Chưa tính được giờ đến. Thứ tự giao vẫn giữ nguyên.',
  /** Điểm giao của chuyến đổi trong lúc đang sắp (người khác thêm hoặc bớt). */
  invalid: 'Danh sách điểm giao của chuyến vừa thay đổi nên chưa chốt được. Màn đã đọc lại chuyến: xem lại thứ tự rồi chốt lại.',
  /** Chốt không xong vì chuyến vừa đổi tình trạng. */
  cancelled: 'Chuyến đã bị huỷ nên không chốt thứ tự giao được nữa.',
  locked: 'Kho đã bắt đầu soạn hàng nên không đổi thứ tự giao được nữa. Chuyến giao theo thứ tự đang hiện.',
  noRoute: {
    title: 'Chưa có quãng đường và giờ đến dự kiến',
    missing: {
      one: 'Điểm chưa có toạ độ: {names}. Thêm toạ độ ở yêu cầu giao trên bản web rồi bấm "Tính lại giờ đến".',
      other: 'Điểm chưa có toạ độ: {names}. Thêm toạ độ ở yêu cầu giao trên bản web rồi bấm "Tính lại giờ đến".',
    },
    missingView: { one: 'Điểm chưa có toạ độ: {names}.', other: 'Điểm chưa có toạ độ: {names}.' },
    depot: 'Kho xuất phát chưa có toạ độ. Chọn lại kho ở màn sửa chuyến trên bản web rồi bấm "Tính lại giờ đến".',
    depotView: 'Kho xuất phát chưa có toạ độ.',
    service: 'Đã chốt thứ tự nhưng chưa tính được giờ đến. Lát nữa bấm "Tính lại giờ đến".',
    other: 'Chưa tính được tuyến cho thứ tự này. Bấm "Tính lại giờ đến" để thử lại.',
    saved: 'Thứ tự giao đã lưu nên vẫn tối ưu xếp hàng được.',
  },
  /** Mỗi đề xuất tuyến theo đuổi điều gì, nói ngắn cho màn điện thoại. */
  goals: {
    SHORTEST: 'Đường ngắn nhất',
    AVOID_CONGESTION: 'Tránh kẹt giờ cao điểm',
    DEADLINE_FIRST: 'Ưu tiên điểm có hạn sớm',
  },
  dialog: {
    changeTitle: 'Đổi thứ tự điểm giao?',
    changeBody: 'Chuyến đang có phương án xếp hàng theo thứ tự cũ. Chốt thứ tự mới thì phương án đó lỗi thời: phải tối ưu xếp hàng lại rồi duyệt lại.',
    /** Chưa đọc được danh sách phương án: hỏi trước nhưng không nói chắc là có. Dùng cả khi chốt lẫn khi duyệt tuyến. */
    staleIfAny: 'Nếu chuyến đang có phương án xếp hàng thì phương án đó sẽ lỗi thời: phải tối ưu xếp hàng lại rồi duyệt lại.',
    approveTitle: 'Tuyến {label} đổi thứ tự điểm giao',
    approveBody: 'Duyệt tuyến này là chuyến giao theo thứ tự mới bên dưới.',
    approveStale: 'Phương án xếp hàng đang có sẽ lỗi thời: phải tối ưu xếp hàng lại rồi duyệt lại.',
    approveSameTitle: 'Duyệt tuyến {label}?',
    approveSameBody: 'Thứ tự điểm giao giữ nguyên.',
    approveLater: 'Chưa duyệt',
    optimizeTitle: 'Tối ưu tuyến có thể đổi thứ tự giao',
    optimizeBody: 'Chuyến đang có phương án xếp hàng. Thứ tự giao đổi thì phương án đó lỗi thời: phải tối ưu xếp hàng lại rồi duyệt lại.',
    optimizeIfAny: 'Nếu chuyến đang có phương án xếp hàng, thứ tự giao đổi thì phương án đó lỗi thời: phải tối ưu xếp hàng lại rồi duyệt lại.',
    optimizeDraft: 'Thứ tự bạn đang sắp chưa chốt nên sẽ mất.',
    compare: 'So thứ tự cũ và mới',
    before: 'Thứ tự đang có',
    after: 'Thứ tự mới',
    turn: 'Lượt giao',
    moved: 'Đổi chỗ, {was}',
    added: 'Đổi chỗ',
    cancel: 'Giữ thứ tự đang có',
    confirm: 'Chốt thứ tự mới',
    approve: 'Duyệt tuyến {label}',
    optimize: 'Vẫn tối ưu tuyến',
  },
} as const
