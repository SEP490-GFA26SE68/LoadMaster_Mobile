import type { ReactNode } from 'react'

import type { DriverNotice } from '@/features/notifications/notifications'

export type * from './driver-model-stop'
export type * from './driver-model-trip'

/*
 * Dữ liệu màn tài xế ở dạng màn cần, không phụ thuộc nguồn. Kho mẫu dựng nó từ logic chép của web (`delivery-progress.ts`,
 * `driver-plan.ts`, `stop-timing.ts`…); backend dựng từ DTO của nó và để trống phần chưa có. Trường vắng nghĩa là nguồn không biết —
 * màn bỏ hẳn phần đó, không điền số thay.
 */

/**
 * Việc tài xế làm được với nguồn dữ liệu đang dùng. Kho mẫu làm được hết; backend hiện chỉ có một phần. Màn ẩn việc nguồn chưa làm được —
 * không nút giả.
 */
export type DriverCapabilities = {
  /** Mở bảng lương tháng do backend tính. */
  readonly payroll: boolean
  /** Bấm "Xuất phát" ở màn điểm giao khi kho đã xếp xong (kho mẫu: màn mở được trước khi xe chạy). */
  readonly depart: boolean
  /**
   * Bấm "Xuất phát" ngay ở thẻ chuyến Đang xếp hàng của "Chuyến của tôi" (backend: màn điểm giao chỉ mở khi xe đã chạy). Kho chưa xếp
   * xong thì nút mờ kèm lý do.
   */
  readonly departFromList: boolean
  /** Bấm "Đã đến" trước khi dỡ. Không có: tới điểm nào là dỡ được ngay. */
  readonly arrive: boolean
  /** Xác nhận tay một kiện khi nhãn không đọc được (chờ điều phối viên duyệt). */
  readonly manualConfirm: boolean
  /** Báo sự cố cho một kiện (hỏng, thiếu, khách từ chối, khác). */
  readonly deliveryIssues: boolean
  /** Báo sự cố trên đường (tắc đường, hỏng xe…) cho cả chuyến. */
  readonly tripExceptions: boolean
  /** Gửi vị trí điện thoại làm vị trí xe. */
  readonly gps: boolean
  /** Chuông thông báo. */
  readonly notifications: boolean
  /** Vị trí GPS chỉ ở lại kho mẫu trong máy (không có máy chủ nào nhận). */
  readonly gpsLocalOnly: boolean
  /** Nhận chuyến đang mở (phiếu xin chuyến). */
  readonly tripClaims: boolean
}

/**
 * Việc **máy chủ** đã bật cho tài xế, hỏi lúc chạy: khác `DriverCapabilities` (việc adapter làm được), hai việc này cần máy chủ bản mới
 * và nơi lưu đã tạo.
 */
export type DriverSupport = {
  /** Lưu ảnh giao hàng và chữ ký người nhận. */
  readonly deliveryProof: boolean
  /** Nhận lại việc ghi lúc mất mạng (`Idempotency-Key`, `X-Occurred-At`). */
  readonly offlineReplay: boolean
}

export type TripClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'

/** Trạng thái chuyến máy chủ trả trên danh sách đang mở (xin nhận được: Nháp, Đã lập kế hoạch, Đang xếp hàng). */
export type OpenTripStatus = 'DRAFT' | 'PLANNED' | 'LOADING' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED'

/** Chuyến chưa có tài xế tài xế có thể xin nhận. */
export type OpenTrip = {
  readonly id: string
  readonly tripId: string
  readonly tripCode: string
  readonly tripName: string
  readonly departureTime: string | null
  readonly originWarehouse: string
  readonly stopCount: number
  readonly myClaimStatus: TripClaimStatus | null
  readonly myRejectReason: string | null
  readonly status: OpenTripStatus | null
}

/** Phiếu xin chuyến của tài xế. */
export type DriverTripClaim = {
  readonly id: string
  readonly tripId: string
  readonly driverUserId: string
  readonly driverName: string
  readonly driverPhone: string
  readonly status: TripClaimStatus
  readonly note: string | null
  readonly createdAt: string
  readonly decidedById: string | null
  readonly decidedByName: string | null
  readonly decidedAt: string | null
  readonly rejectReason: string | null
}

export type DriverPayrollTripLine = {
  readonly tripId: string
  readonly tripCode: string
  readonly planKg: number
  readonly sharePercent: number
  readonly allocatedKg: number
  /** Hoa hồng theo khối lượng của tài xế ở chuyến này. */
  readonly kgAmountVnd: number
  /** Phần tiền bốc dỡ của tài xế ở chuyến này. */
  readonly handlingAmountVnd: number
  readonly totalAmountVnd: number
}

/**
 * Bảng lương tài xế nhìn thấy:
 * - `notCalculated`: công ty chưa cấu hình mức lương cho tháng.
 * - `baseOnly`: tháng chưa chốt, chỉ biết lương cứng; hoa hồng và bốc dỡ hiện sau khi chốt.
 * - `calculated`: tháng đã chốt, có đủ lương cứng + hoa hồng + bốc dỡ.
 */
export type DriverPayrollStatement =
  | { readonly kind: 'notCalculated'; readonly period: string }
  | {
      readonly kind: 'baseOnly'
      readonly period: string
      readonly status: 'DRAFT' | null
      readonly baseSalaryVnd: number
    }
  | {
      readonly kind: 'calculated'
      readonly period: string
      readonly status: 'DRAFT' | 'LOCKED'
      readonly baseSalaryVnd: number
      readonly totalKg: number
      readonly kgRateVndPerKg: number
      readonly commissionPercent: number
      readonly kgAmountVnd: number
      readonly handlingFeeVndPerKg: number
      readonly handlingDriverPercent: number
      readonly handlingAmountVnd: number
      readonly totalSalaryVnd: number
      readonly trips: readonly DriverPayrollTripLine[]
    }

/**
 * Câu của một thông báo ở chuông tài xế: việc của chuyến mình, xác nhận tay của mình bị từ chối, trả lời yêu cầu hỗ trợ (máy chủ còn báo
 * yêu cầu chỉ đổi trạng thái: `ticketUpdated`).
 */
export type DriverNotificationKind = DriverNotice | 'claimRejected' | 'manualRejected' | 'ticketReplied' | 'ticketUpdated'

export type DriverNotification = {
  readonly id: string
  /** ISO 8601 */
  readonly at: string
  readonly kind: DriverNotificationKind
  /** Đối tượng: mã chuyến kèm tên tuyến, hoặc mã yêu cầu hỗ trợ. */
  readonly target: { readonly id: string; readonly label: string | undefined }
  /** Mã chuyến mở được từ thông báo; vắng khi tài xế không còn mở được chuyến đó. */
  readonly tripId: string | undefined
  /** Chi tiết tài xế cần đọc: lý do, số kiện, mã kiện… (chỉ tham số của câu). */
  readonly details: Readonly<Record<string, string | number>>
  /** Đã đọc theo máy chủ; vắng khi nguồn không giữ "đã đọc" (kho mẫu: màn giữ trong bộ nhớ, `notification-read.ts`). */
  readonly read?: boolean
}

/**
 * Nội dung của một tờ trượt dưới dạng dữ liệu: tiêu đề, mô tả, đang ghi, hàng nút chân tờ, thân tờ. Nhờ vậy một `Sheet` duy nhất hiện
 * được nhiều việc nối nhau (tờ "Thêm" của tài xế) mà không phải đóng tờ này rồi mở tờ khác — trên iOS, mở một Modal trong lúc Modal
 * khác đang đóng không chắc hiện được.
 */
export type SheetView = {
  readonly title: string
  readonly description?: string
  readonly busy: boolean
  readonly footer: ReactNode
  readonly body: ReactNode
}
