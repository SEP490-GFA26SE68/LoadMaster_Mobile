import type { DeliveryIssueKind, LabelVerifyMethod, ManualConfirmReason, TripExceptionType } from '@/lib/mock-db'

import type { DeliveryMode } from './delivery-progress'
import type { DeliveryArea, DeliveryLayer } from './driver-plan'
import type { StopTiming } from './stop-timing'
import type { DriverTripStop, TripHead } from './driver-model-trip'

/** Cách kiện đã được đối chiếu khi dỡ / nhận. */
export type VerifyVia = LabelVerifyMethod | 'MANUAL_PENDING' | 'MANUAL_APPROVED'

/** Một kiện phải dỡ ở điểm đang giao, theo thứ tự dỡ. */
export type StopItem = {
  /** Mã nguồn dùng để ghi (kho mẫu: mã instance; backend: mã kiện). */
  readonly id: string
  /** Mã in trên nhãn, hiện trên màn. */
  readonly label: string
  readonly name: string
  readonly packageTypeName?: string
  readonly weightKg: number | undefined
  readonly lengthCm?: number
  readonly widthCm?: number
  readonly heightCm?: number
  readonly handlingClass?: string
  readonly fragile?: boolean
  readonly note?: string
  readonly unloadingOrder: number
  /** Vùng và lớp trong thùng; vắng khi nguồn không có vị trí xếp. */
  readonly place: { readonly area: DeliveryArea; readonly layer: DeliveryLayer } | undefined
  readonly unloaded: boolean
  readonly via: VerifyVia | undefined
  /** Lý do điều phối viên từ chối xác nhận tay — kiện cần kiểm lại. */
  readonly rejectedReason: string | undefined
  readonly issueKind: DeliveryIssueKind | undefined
  /** Luồng tài xế hiện không đánh dấu hoàn trả trên xe: sự cố vẫn giao cho bên nhận. */
  readonly returned: boolean
  /** Việc vừa làm với kiện này còn nằm trên máy, chờ gửi. */
  readonly queued?: boolean
}

/** Khoá của một điểm cho lệnh ghi: số điểm (kho mẫu) và mã điểm của nguồn (backend). */
export type StopKey = { readonly number: number; readonly ref: string }

export type StopInfo = StopKey & {
  readonly name: string
  readonly address: string
  readonly phone: string | undefined
  readonly contactName: string | undefined
  readonly lat: number | undefined
  readonly lng: number | undefined
}

/** Tuyến vẽ trên màn chỉ đường trong app (kho + điểm có toạ độ). */
export type DriverRouteMap = {
  readonly depot: { readonly name: string; readonly lat: number; readonly lng: number }
  readonly stops: readonly { readonly id: string; readonly number: number; readonly name: string; readonly lat: number; readonly lng: number }[]
  /** Polyline Goong khi nguồn có; không có thì bản đồ nối thẳng kho → điểm. */
  readonly path?: readonly { readonly lat: number; readonly lng: number }[]
  readonly planVersion?: number
  /** Bước chỉ dẫn của đoạn đang đi (leg trùng số điểm hiện tại). */
  readonly guidanceSteps?: readonly unknown[]
}

/** Hoàn tất điểm sẽ ghi gì — hộp hỏi lại đọc từ đây. */
export type StopCompletionInfo = {
  readonly delivered: number
  readonly returned: readonly { readonly id: string; readonly label: string; readonly name: string }[]
  /** Nhận dọc đường đã bỏ: luôn 0. */
  readonly picked: number
  readonly issues: number
  /** Điểm kế tiếp; vắng là điểm cuối. Vắng cả khi nguồn không biết điểm kế tiếp: `nextKnown` nói rõ. */
  readonly next: { readonly number: number; readonly name: string } | undefined
  readonly nextKnown: boolean
}

/**
 * Máy chủ trả sau POST hoàn tất điểm: `tripCompleted` là hết chuyến; `hasNext` là còn điểm chưa xong. Cả hai sai khi máy chủ cũ không
 * nói — màn tin `StopCompletionInfo.next` khi nguồn biết cả tuyến.
 */
export type CompleteStopResult = {
  readonly tripCompleted: boolean
  readonly hasNext: boolean
  /** Mất mạng: việc hoàn tất nằm trên máy; còn điểm kế tiếp hay không chỉ biết khi máy chủ đã nhận. */
  readonly queued?: boolean
}

/** Màn xen giữa sau khi hoàn tất một điểm: còn điểm thì quay lại chuyến; hết thì về Chuyến của tôi. */
export type StopOutcome = {
  readonly stopNumber: number
  readonly stopName: string
  readonly stopCount: number
  readonly pickup: boolean
  readonly delivered: number
  readonly returned: readonly { readonly id: string; readonly label: string; readonly name: string }[]
  readonly issues: number
  readonly picked: number
  readonly tripCompleted: boolean
  readonly next: { readonly number: number; readonly name: string } | undefined
}

/** Màn điểm giao của một chuyến. */
export type StopScreen = {
  readonly mode: DeliveryMode
  readonly stop: StopInfo
  /** Mọi điểm của chuyến theo thứ tự đi (dải tiến độ, danh sách điểm); có thể chỉ có điểm hiện tại khi nguồn không biết cả tuyến. */
  readonly stops: readonly DriverTripStop[]
  readonly stopCount: number
  /** Đã bấm "Đã đến" (hoặc nguồn không có bước này). */
  readonly arrived: boolean
  readonly arrivedAt: string | undefined
  /** Giờ đến / hạn của điểm đang giao; vắng khi nguồn không có. */
  readonly timing: StopTiming | undefined
  /** Giờ đến do máy chủ tính: dòng nguồn không kèm MOCK RESULT. */
  readonly etaFromServer?: true
  readonly items: readonly StopItem[]
  /** Kiện của điểm hỏng lúc xếp, bị bỏ lại kho. */
  readonly leftAtWarehouse: number
  readonly total: number
  readonly doneCount: number
  readonly issueCount: number
  /** Chưa dỡ: còn thì chưa hoàn tất được điểm. Sự cố chỉ ghi nhận, kiện vẫn phải dỡ. */
  readonly remaining: number
  /** Còn đối chiếu được: chưa dỡ. */
  readonly verifiable: number
  /** Xác nhận tay của điểm còn chờ điều phối viên duyệt. */
  readonly pendingConfirms: number
  readonly completion: StopCompletionInfo
  /** Tên kiện theo mã nguồn, cho câu "kiện này thuộc điểm khác". */
  readonly names: Readonly<Record<string, string>>
  /** Bao lâu nữa nên đọc lại (vị trí xe, giờ đến); `null` khi không cần. */
  readonly refreshMs: number | null
  /** Kho + điểm có toạ độ để vẽ chỉ đường trong app; vắng khi nguồn không biết. */
  readonly routeMap: DriverRouteMap | undefined
}

export type SummaryIssue = {
  readonly stop: number
  readonly kind: DeliveryIssueKind
  /** Vắng là sự cố của cả điểm. */
  readonly item: { readonly id: string; readonly name: string } | undefined
  readonly note: string
}

export type TripSummaryModel = {
  readonly stopCount: number
  readonly delivered: number
  readonly startedAt: string | undefined
  readonly completedAt: string | undefined
  readonly issues: readonly SummaryIssue[]
  readonly stops: readonly { readonly number: number; readonly name: string; readonly completedAt: string | undefined; readonly delivered: number; readonly issues: number }[]
}

/** Một chuyến của tài xế theo pha: màn nói lý do khi chưa / không còn giao được. */
export type DriverTripScreen =
  | { readonly kind: 'cancelled'; readonly trip: TripHead; readonly reason: string }
  | { readonly kind: 'noPlan'; readonly trip: TripHead }
  | { readonly kind: 'planning'; readonly trip: TripHead; readonly replan: 'DAMAGED' | 'SHORTAGE' | undefined }
  | { readonly kind: 'noStops'; readonly trip: TripHead }
  | { readonly kind: 'completed'; readonly trip: TripHead; readonly summary: TripSummaryModel | undefined }
  /** Điểm hiện tại đã hoàn tất trên máy, chờ gửi: điểm kế tiếp mở khi máy chủ đã nhận. */
  | { readonly kind: 'queuedStop'; readonly trip: TripHead; readonly stopName: string }
  /** `savedAt`: mất mạng, màn là lần đọc lúc này (mốc ms). */
  | { readonly kind: 'stop'; readonly trip: TripHead; readonly screen: StopScreen; readonly savedAt?: number }

/** Đối chiếu một kiện bằng nhãn: quét (`QR`) hoặc gõ mã in trên nhãn (`CODE`). */
export type VerifyCodeInput = { readonly stop: StopKey; readonly method: LabelVerifyMethod; readonly code: string }

export type ManualConfirmRequest = { readonly stop: StopKey; readonly itemId: string; readonly reason: ManualConfirmReason; readonly note: string | undefined }

export type DeliveryIssueRequest = { readonly stop: StopKey; readonly itemId: string; readonly kind: DeliveryIssueKind; readonly note: string | undefined }

export type TripExceptionRequest = { readonly type: TripExceptionType; readonly description: string; readonly delayMinutes: number }

/** Một sự cố trên đường đã được báo cáo cho chuyến đang chạy. */
export type DriverTripException = {
  readonly id: string
  readonly type: TripExceptionType
  readonly description: string
  readonly delayMinutes: number
  readonly status: 'OPEN' | 'ESCALATED' | 'RESOLVED'
  readonly stopNumber?: number
  readonly reportedAt: string
  readonly reportedBy?: string
  readonly escalationReason?: string
  readonly resolutionNote?: string
  readonly resolvedAt?: string
}

/** Vị trí điện thoại gửi làm vị trí xe: độ, km/h, độ (0–360). */
export type LocationRequest = { readonly lat: number; readonly lng: number; readonly speedKmh?: number; readonly heading?: number }

/** Kiện vừa được ghi (dỡ hoặc nhận). */
export type RecordedItem = { readonly id: string }

/** Các kiện vừa được ghi dỡ trong một lần quét của điểm giao. */
export type RecordedStop = { readonly ids: readonly string[] }
