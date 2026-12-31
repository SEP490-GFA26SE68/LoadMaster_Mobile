/**
 * Mã nghiệp vụ của nguồn backend mà kho mẫu không có (kho mẫu có câu riêng ở nhánh `dataErrors`, chép từ web). Adapter `http` đổi phản
 * hồi lỗi của backend sang các mã này khi backend không trả mã, hoặc giữ đúng tên `ErrorCode` của backend khi mã đó có câu ở đây; màn
 * hiện câu qua `dataErrorMessage` như mọi lỗi khác.
 */
export const backendErrors = {
  PACKAGE_CODE_UNKNOWN: 'Mã {code} không khớp kiện nào của điểm đang giao.',
  PACKAGE_ALREADY_UNLOADED: 'Kiện {code} đã được ghi dỡ rồi.',
  PACKAGE_NOT_AT_STOP: 'Kiện {code} không thuộc điểm đang giao. Chưa ghi gì — để kiện lại trên xe.',
  STOP_NOT_COMPLETABLE: 'Máy chủ chưa cho hoàn tất điểm {name}: còn kiện chưa dỡ.',
  TRIP_NOT_IN_TRANSIT: 'Chuyến {tripId} không còn trong danh sách chuyến đang vận chuyển của bạn.',
  /** Mã của bên gửi trùng nhiều kiện của điểm: không biết là kiện nào. */
  UNLOAD_CODE_AMBIGUOUS: 'Mã {code} trùng {count} kiện của điểm này — gõ mã QR hoặc mã vạch in trên nhãn của kiện.',
  LOADING_NOT_COMPLETED: 'Kho chưa xếp xong hàng cho chuyến này, chưa xuất phát được.',
  DELIVERY_STOP_ALREADY_COMPLETED: 'Điểm giao này đã hoàn tất.',
  DELIVERY_STOP_NOT_CURRENT: 'Chưa tới lượt điểm giao này — hoàn tất điểm đang giao trước.',
  DELIVERY_STOP_NOT_ARRIVED: 'Chưa báo đã đến điểm này. Bấm "Đã đến điểm" trước khi dỡ hoặc báo sự cố.',
  DELIVERY_STOP_NOT_FOUND: 'Không tìm thấy điểm giao này trong chuyến của bạn. Kéo xuống để đọc lại.',
  // Bằng chứng giao hàng (ảnh, chữ ký người nhận)
  DELIVERY_PROOF_UNAVAILABLE: 'Máy chủ chưa bật phần lưu ảnh và chữ ký khi giao hàng.',
  DELIVERY_PROOF_EMPTY: 'Cần ít nhất một ảnh hoặc chữ ký.',
  DELIVERY_PROOF_TOO_MANY: 'Mỗi điểm lưu tối đa 3 ảnh và một chữ ký.',
  DELIVERY_PROOF_FILE_INVALID: 'Máy chủ không đọc được một ảnh. Xoá ảnh đó rồi chụp lại.',
  DELIVERY_PROOF_FILE_TOO_LARGE: 'Ảnh hoặc chữ ký quá lớn. Xoá bớt ảnh rồi thử lại.',
  DELIVERY_PROOF_FILE_NOT_FOUND: 'Ảnh này không còn trên máy chủ: bằng chứng của điểm vừa được lưu lại.',
  DELIVERY_ISSUE_NOTE_REQUIRED: 'Sự cố loại "Khác" cần ghi chú.',
  MANUAL_CONFIRM_NOTE_REQUIRED: 'Lý do "Khác" cần ghi chú.',
  /** Máy chủ không nói còn bao nhiêu xác nhận tay chờ (mã `MANUAL_CONFIRM_PENDING` của kho mẫu có số). */
  STOP_MANUAL_CONFIRM_PENDING: 'Còn xác nhận tay chờ điều phối viên duyệt — chưa hoàn tất điểm được.',
  // Màn điều phối viên và quản lý công ty nối backend
  // Thứ tự điểm giao và tuyến của chuyến (`trips/stop-order/stop-order-http.ts`)
  TRIP_NOT_EDITABLE: 'Chuyến đã sang pha vận hành, không sửa được nữa.',
  TRIP_HAS_NO_STOPS: 'Chuyến chưa có điểm giao nào nên chưa tối ưu tuyến được.',
  ROUTE_PLAN_NOT_FOUND: 'Không tìm thấy phương án tuyến này. Kéo xuống để đọc lại chuyến.',
  ROUTE_PLAN_NOT_CANDIDATE: 'Chỉ duyệt được phương án tuyến A · B · C của lần tối ưu.',
  ROUTE_PLAN_ALREADY_APPROVED: 'Phương án tuyến này đã được duyệt.',
  ROUTE_OPTIMIZATION_JOB_NOT_FOUND: 'Không tìm thấy lần tối ưu tuyến này. Bấm tối ưu lại.',
  /** Mã của app: máy chủ trả `MISSING_STOP_COORDINATES` không kèm số điểm. */
  ROUTE_STOPS_UNLOCATED: 'Còn điểm giao chưa có toạ độ nên chưa tối ưu tuyến được. Vẫn chốt thứ tự giao được.',
  /** Hai mã của app cho cùng mã đó khi tìm tuyến khác lúc có sự cố: đổi được mã điểm sang số điểm, và không đổi được. */
  REROUTE_STOPS_UNLOCATED: 'Điểm giao số {stopNumbers} chưa có toạ độ nên chưa tìm được tuyến khác.',
  REROUTE_NEXT_STOP_UNLOCATED: 'Điểm giao kế tiếp chưa có toạ độ nên chưa tìm được tuyến khác.',
  /** Mã của app: lần tối ưu tuyến máy chủ đã bỏ. */
  ROUTE_OPTIMIZATION_FAILED: 'Chưa tối ưu được tuyến. Thứ tự giao không đổi; thử lại sau.',
  // Lần chạy xếp hàng máy chủ dừng giữa chừng vì dữ liệu của chuyến vừa đổi (không trừ credit); cùng câu với bản web
  TRIP_INPUT_CHANGED: 'Đã dừng vì hàng hoặc xe của chuyến vừa đổi. Lần chạy này không trừ credit. Chạy lại để xếp theo dữ liệu mới.',
  STOP_ORDER_CHANGED: 'Đã dừng vì thứ tự điểm giao vừa đổi. Lần chạy này không trừ credit. Chạy lại để xếp theo thứ tự mới.',
  TRIP_NOT_FOUND: 'Không tìm thấy chuyến này, hoặc chuyến không thuộc công ty của bạn.',
  TRIP_REPORT_NOT_AVAILABLE: 'Chuyến chưa có báo cáo: chỉ chuyến đã giao hoặc bị huỷ lúc đang vận chuyển mới có.',
  PAYROLL_RATE_ALREADY_EXISTS: 'Đã có phiên bản mức lương bắt đầu từ tháng này.',
  PAYROLL_PERIOD_LOCKED: 'Bảng lương đã chốt nên không thể thay đổi hoặc tính lại.',
  PAYROLL_DATA_INCOMPLETE: 'Chuyến có dữ liệu phương án khối lượng hoặc quãng đường còn thiếu.',
  PAYROLL_INVALID_DRIVER_ASSIGNMENT: 'Phân công tài xế nhận lương năng suất không hợp lệ.',
  PAYROLL_INVALID_AMOUNT: 'Khối lượng, quãng đường và đơn giá phải là số không âm.',
  PAYROLL_PENALTY_NOTE_REQUIRED: 'Có tiền phạt thì phải ghi lý do phạt.',
  PAYROLL_PENALTY_EXCEEDS_SALARY: 'Tiền phạt không được lớn hơn tổng lương tháng của nhân viên này.',
  PAYROLL_INVALID_OVERTIME_DAYS: 'Số ngày tăng ca phải từ 0 đến số ngày của tháng.',
  TRIP_EXCEPTION_NOT_FOUND: 'Sự cố này không còn trên chuyến. Kéo xuống để đọc lại.',
  GPS_TRIP_NOT_IN_TRANSIT: 'Chuyến không còn đang vận chuyển.',
  NO_PENDING_DELIVERY_STOP: 'Chuyến không còn điểm nào chờ giao nên không có tuyến để tìm.',
  INVALID_REROUTE_INDEX: 'Lựa chọn tuyến này không còn dùng được. Đóng lại rồi tìm tuyến khác.',
  DELIVERY_REQUIREMENT_NOT_FOUND: 'Không tìm thấy yêu cầu giao này.',
  DELIVERY_REQUIREMENT_NOT_IN_TRIP: 'Yêu cầu giao này không thuộc chuyến.',
  CONTACT_NOTE_REQUIRED: 'Ghi lại nội dung đã liên hệ khách trước khi nhập hạn mới.',
  STAGING_SHORTAGE_NOT_FOUND: 'Báo thiếu này không còn. Kéo xuống để đọc lại.',
  STAGING_SHORTAGE_NOT_OPEN: 'Báo thiếu này đã được xử lý.',
  MANUAL_CONFIRM_NOT_FOUND: 'Xác nhận tay này không còn. Kéo xuống để đọc lại.',
  // Đăng nhập qua Keycloak của backend
  SIGN_IN_FAILED: 'Máy chủ đăng nhập không nhận lượt đăng nhập này. Thử lại; vẫn không được thì báo cho quản trị hệ thống.',
  /** Tài khoản đang dùng mật khẩu tạm (vừa được cấp hoặc vừa đặt lại): phải đặt mật khẩu mới trước khi vào app. */
  PASSWORD_CHANGE_REQUIRED: 'Tài khoản cần đặt mật khẩu mới trước khi đăng nhập.',
  SIGN_IN_REJECTED: 'Máy chủ không nhận phiên vừa đăng nhập: cấu hình đăng nhập của app và của máy chủ chưa khớp. Báo cho quản trị hệ thống.',
  PROFILE_UNAVAILABLE: 'Không đọc được hồ sơ tài khoản từ máy chủ. Thử đăng nhập lại.',
  PROFILE_NOT_FOUND: 'Tài khoản đăng nhập chưa gắn với người dùng nào của LoadMaster. Liên hệ quản trị công ty.',
  ROLE_UNKNOWN: 'Tài khoản có vai trò "{role}" mà app chưa hỗ trợ. Liên hệ quản trị công ty.',
  /** Chỉ DRIVER và WAREHOUSE được phép đăng nhập vào mobile app. */
  ROLE_NOT_SUPPORTED: 'Phần mềm không hỗ trợ đăng nhập cho tài khoản.',
  // Đặt lại mật khẩu qua mã gửi tới email. Máy chủ trả 400 không kèm mã: mỗi bước một câu chung
  RESET_REQUEST_REFUSED: 'Chưa gửi được mã: bạn vừa yêu cầu mã hoặc đã yêu cầu quá nhiều lần. Đợi vài phút rồi thử lại.',
  RESET_CODE_INVALID: 'Mã không đúng hoặc đã hết hạn. Kiểm tra lại mã, hoặc gửi mã mới.',
  RESET_SESSION_EXPIRED: 'Phiên đặt lại mật khẩu đã hết hạn. Bắt đầu lại từ bước nhập email.',
  // Máy chủ trả kèm mã: câu đúng lý do
  OTP_RESEND_COOLDOWN: 'Bạn vừa yêu cầu mã. Đợi một phút rồi gửi lại.',
  OTP_REQUEST_LIMIT_EXCEEDED: 'Bạn đã yêu cầu mã quá nhiều lần. Thử lại sau.',
  OTP_EXPIRED: 'Mã đã hết hạn hoặc không còn dùng được. Bấm Gửi lại mã để nhận mã mới.',
  OTP_INCORRECT: 'Mã không đúng. Kiểm tra lại mã trong email.',
  OTP_ATTEMPTS_EXCEEDED: 'Bạn đã nhập sai mã quá nhiều lần. Bấm Gửi lại mã để nhận mã mới.',
  // Màn kho nối backend: phiên xếp của máy chủ (`warehouse-http.ts`)
  TRIP_NOT_LOADING: 'Chuyến không còn ở Đang xếp hàng, không mở được phiên xếp.',
  LOADING_EXECUTION_NOT_FOUND: 'Không tìm thấy phiên xếp hàng của chuyến.',
  TRIP_ALREADY_LOADING: 'Chuyến đã bắt đầu xếp hàng.',
  TRIP_NOT_READY_FOR_LOADING: 'Chỉ bắt đầu xếp được chuyến Đã lập kế hoạch.',
  NO_APPROVED_LOAD_PLAN: 'Chuyến chưa có phương án đã duyệt.',
  PLACEMENT_ALREADY_CONFIRMED: 'Kiện này đã được xác nhận xếp.',
  PLACEMENT_NOT_FOUND: 'Không tìm thấy vị trí của kiện trong phương án.',
  PLACEMENT_NOT_IN_PLAN: 'Kiện này không thuộc phương án đang xếp.',
  PACKAGE_NOT_IN_LOADING_PLAN: 'Kiện này không thuộc phương án đang xếp của chuyến.',
  INVALID_SEQUENCE_ORDER: 'Chưa tới lượt kiện này — xếp theo đúng thứ tự.',
  DEVIATION_ALREADY_RECORDED: 'Sai lệch của kiện này đã được ghi.',
  INCOMPLETE_LOADING: 'Còn kiện chưa xếp, chưa hoàn tất được.',
  LOADING_MANUAL_CONFIRM_PENDING: 'Còn xác nhận tay chờ điều phối viên duyệt — chưa hoàn tất xếp được.',
  /** Mã `STAGING_INCOMPLETE` của máy chủ — không kèm số kiện như mã cùng tên của kho mẫu, nên adapter đổi sang mã này. */
  STAGING_NOT_READY: 'Chưa soạn đủ hàng vào khu chờ, hoặc còn kiện báo thiếu chờ điều phối viên quyết — chưa xếp được.',
  /** Máy chủ kiểm lại mã đã quét / gõ với kiện: gõ mã so Package Code, quét so mã QR hoặc mã vạch. */
  PACKAGE_CODE_MISMATCH: 'Mã không khớp kiện cần xác nhận trong phiên xếp này. Hãy kiểm tra Package Code trên nhãn.',
  VALIDATION_ERROR: 'Dữ liệu chưa hợp lệ, kiểm tra lại các ô.',
  /** Phiên đọc lại sau khi ghi không cho thấy điều vừa ghi (máy khác vừa ghi), hoặc máy chủ báo dữ liệu đã đổi. */
  CONFLICT: 'Dữ liệu bị trùng hoặc đã thay đổi trên máy chủ. Tải lại rồi thử lại.',
  // Màn phiếu lương nối backend (`payroll-http.ts`)
  PAYROLL_INVALID_PERIOD: 'Kỳ lương không hợp lệ. Chọn lại tháng cần xem.',
  PAYROLL_PERIOD_NOT_FOUND: 'Không tìm thấy kỳ lương này.',
  PAYROLL_RATE_EFFECTIVE_DATE_TOO_EARLY: 'Mức lương mới chỉ được áp dụng từ tháng sau (hoặc từ tháng này đối với công ty mới).',
  PAYROLL_KPI_BONUS_REQUIRED: 'Đã nhập chỉ tiêu KPI thì phải nhập tiền thưởng KPI lớn hơn 0.',
  USER_NOT_FOUND: 'Không tìm thấy người này trong công ty của bạn.',
  PAYROLL_FUTURE_PERIOD_CANNOT_LOCK: 'Chỉ được chốt bảng lương từ tháng hiện tại trở về trước.',
  PAYROLL_RATE_NOT_CONFIGURED: 'Công ty chưa cấu hình đơn giá lương cho kỳ này.',
  // Phiếu xin chuyến của tài xế
  TRIP_CLAIM_NOT_FOUND: 'Không tìm thấy phiếu xin chuyến.',
  TRIP_CLAIM_DUPLICATE: 'Bạn đã gửi phiếu xin chuyến này rồi.',
  DRIVER_TRIP_UNFINISHED: 'Bạn còn chuyến chưa hoàn thành.',
  TRIP_CLAIM_TRIP_TAKEN: 'Chuyến này đã có tài xế nhận.',
  TRIP_CLAIM_TRIP_NOT_OPEN: 'Chuyến không còn ở trạng thái cho phép nhận.',
  TRIP_CLAIM_ALREADY_DECIDED: 'Phiếu xin chuyến này đã có quyết định.',
  TRIP_CLAIM_NOT_OWN: 'Bạn không thể thao tác trên phiếu của người khác.',
  // Xe ở kho (ghi nhận xe có mặt ở kho)
  VEHICLE_WAREHOUSE_FORBIDDEN: 'Bạn không được phân công ở kho này.',
  VEHICLE_TRANSFER_CONFLICT: 'Xe đang được điều chuyển giữa hai kho nên chưa ghi nhận được.',
  VEHICLE_PRESENCE_CONFLICT: 'Trạng thái xe vừa đổi nên chưa ghi nhận được — tải lại rồi thử lại.',
  PRESENCE_VEHICLE_BUSY: 'Xe đang ở một chuyến Đang xếp hàng hoặc Đang vận chuyển nên chưa ghi nhận được ở đây.',
  VEHICLE_NOT_FOUND: 'Không tìm thấy xe này.',
  INVALID_INPUT: 'Dữ liệu gửi đi chưa hợp lệ.',
  // Yêu cầu hỗ trợ (/api/support-tickets)
  SUPPORT_TICKET_NOT_FOUND: 'Không tìm thấy yêu cầu hỗ trợ này.',
  SUPPORT_TICKET_CLOSED: 'Yêu cầu hỗ trợ đã đóng nên không nhận thêm trả lời. Gửi yêu cầu mới nếu cần hỗ trợ thêm.',
  // Kho kiện: thêm, sửa kiện và nhãn PDF máy chủ dựng (`packages-http.ts`)
  PACKAGE_NOT_FOUND: 'Không tìm thấy kiện hàng.',
  PACKAGE_TYPE_NOT_FOUND: 'Không tìm thấy loại kiện.',
  PACKAGE_TYPE_CODE_ALREADY_EXISTS: 'Mã loại kiện này đã có. Nhập mã khác.',
  PACKAGE_TYPE_STILL_USED: 'Loại kiện này còn kiện dùng nên không xoá được.',
  PACKAGE_NOT_EDITABLE: 'Kiện đã lên xe, đã giao hoặc hoàn trả nên không sửa được nữa.',
  INVALID_DELIVERY_REQUIREMENT_TRANSITION: 'Yêu cầu giao không còn chờ xếp chuyến nên không thêm kiện được. Chọn yêu cầu khác.',
  IMPORT_DUPLICATE_GENERATED_CODE: 'Mã kiện này đã có. Nhập mã khác.',
  IMPORT_INVALID_QUANTITY: 'Số lượng phải từ 1 tới 1.000 kiện.',
  IMPORT_BLANK_PACKAGE_CODE: 'Chưa nhập mã kiện.',
  IMPORT_DECIMAL_SCALE_EXCEEDED: 'Kích thước và khối lượng chỉ lấy tối đa hai chữ số lẻ.',
  EXPORT_TOO_MANY_PACKAGES: 'Chọn quá nhiều kiện cho một lần in nhãn.',
  EXPORT_FAILED: 'Không tạo được file xuất. Thử lại sau.',
  TRIP_HAS_NO_PACKAGES: 'Chuyến chưa có kiện nào nên chưa có nhãn để in.',
  // Lỗi của máy khi dựng, ghi, in, chia sẻ tệp PDF (`lib/pdf-file.ts`)
  PDF_BUILD_FAILED: 'Không dựng được tệp PDF. Thử lại.',
  PDF_SAVE_FAILED: 'Không lưu được tệp PDF vào máy. Kiểm tra dung lượng trống rồi thử lại.',
  PRINT_FAILED: 'Không in được. Kiểm tra máy in rồi thử lại, hoặc chia sẻ tệp PDF.',
  SHARE_FAILED: 'Không mở được hộp chia sẻ của máy. Thử lại.',
  // Trợ lý AI Lumo (POST /api/assistant/messages); ba câu đầu cùng chữ với bản web
  ASSISTANT_UNAVAILABLE: 'Trợ lý AI tạm thời không trả lời được. Thử lại sau ít phút.',
  ASSISTANT_RATE_LIMITED: 'Bạn đã hỏi trợ lý quá nhiều lần trong một giờ. Thử lại sau.',
  ASSISTANT_BUDGET_EXCEEDED: 'Trợ lý AI đã dùng hết hạn mức hôm nay. Thử lại vào ngày mai.',
  ASSISTANT_MESSAGE_TOO_LONG: 'Câu hỏi quá dài. Rút gọn rồi gửi lại.',
  REQUEST_IN_PROGRESS: 'Máy chủ đang xử lý lượt gửi trước. Thử lại sau ít giây.',
  IDEMPOTENCY_KEY_REUSED: 'Máy chủ đã nhận một việc khác mang cùng mã. Bỏ việc này rồi làm lại trên màn.',
  /** Máy hết chỗ nên không giữ được việc lúc mất mạng. */
  DEVICE_STORAGE_FULL: 'Máy không còn chỗ để giữ việc này. Xoá bớt dữ liệu trên máy, hoặc chờ có mạng rồi làm lại.',
} as const
