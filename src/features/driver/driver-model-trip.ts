import type { GeoPoint } from '@/domain/routing'
import type { TripStatus, TripSubStatus } from '@/types/trip'

import type { MyTripGroup } from './my-trips'
import type { EtaSource, StopTiming } from './stop-timing'

/** Một điểm của chuyến trong danh sách điểm: số, tên, số kiện của phương án ở điểm, đã xong chưa, giờ đến / hạn. */
export type DriverTripStop = {
  readonly number: number
  readonly name: string
  /** Vắng khi nguồn không biết số kiện của điểm. */
  readonly packageCount: number | undefined
  readonly done: boolean
  /** Giờ đến dự kiến hoặc giờ đã đến, và hạn; vắng khi điểm đã xong hoặc chuyến chưa có tuyến. */
  readonly timing: StopTiming | undefined
}

/** Một chuyến ở "Chuyến của tôi". */
export type DriverTripRow = {
  /** Mã dùng để mở chuyến (tham số của route). */
  readonly id: string
  /** Mã chuyến hiện trên màn. */
  readonly code: string
  /** Tên tuyến; vắng khi nguồn không có. */
  readonly name: string | undefined
  /** Ngày chạy (`YYYY-MM-DD`) hoặc giờ xuất phát (ISO 8601). */
  readonly date: string | undefined
  readonly vehicleName: string
  readonly status: TripStatus
  readonly sub: TripSubStatus | null
  readonly manualSub: TripSubStatus | null
  readonly stopCount: number
  readonly packageCount: number | undefined
  readonly totalWeightKg?: number
  readonly totalDistanceMeters?: number
  readonly estimatedDurationSeconds?: number
  readonly estimatedCompletionTime?: string
  /** Đang vận chuyển: điểm chưa hoàn tất đầu tiên. */
  readonly currentStop: number | undefined
  readonly completedAt: string | undefined
  readonly issueCount: number
  /** Xác nhận tay bị điều phối viên từ chối, kiện chưa được kiểm lại. */
  readonly recheck: number
  /** Các điểm theo thứ tự đi — chỉ chuyến đang vận chuyển và xếp xong chờ xuất phát. */
  readonly stops: readonly DriverTripStop[]
  /** Nguồn của các giờ đến dự kiến trong danh sách điểm (một dòng nguồn cho cả thẻ). */
  readonly etaSources: readonly EtaSource[]
  /** Giờ đến do máy chủ tính: dòng nguồn không kèm MOCK RESULT. */
  readonly etaFromServer?: true
}

export type DriverTrips = {
  readonly groups: Readonly<Record<MyTripGroup, readonly DriverTripRow[]>>
  /** Toàn bộ lịch sử chuyến đã giao (mới nhất trước), dùng cho màn Lịch sử giao hàng. */
  readonly history?: readonly DriverTripRow[]
  /** Bao lâu nữa nên đọc lại giờ đến dự kiến của chuyến đang chạy; `null` khi không cần. */
  readonly refreshMs: number | null
  /** Mất mạng: danh sách là lần đọc lúc này (mốc ms). */
  readonly savedAt?: number
}

export type TripHead = { readonly id: string; readonly code: string; readonly name: string | undefined }

/** Kiện hàng thuộc một điểm dừng trong màn hình chi tiết chuyến của tài xế. */
export type DriverTripDetailPackage = {
  readonly id: string
  readonly code: string
  readonly barcode: string
  readonly name: string
  readonly packageTypeName?: string
  readonly weightKg?: number
  readonly lengthCm?: number
  readonly widthCm?: number
  readonly heightCm?: number
  readonly status: string
  readonly unloadOrder?: number
  readonly handlingClass?: string
  readonly fragile?: boolean
  readonly note?: string
}

/** Điểm dừng trong màn hình chi tiết chuyến của tài xế. */
export type DriverTripDetailStop = {
  readonly id: string
  readonly number: number
  readonly name: string
  readonly address: string
  readonly lat?: number
  readonly lng?: number
  readonly status: 'PENDING' | 'ARRIVED' | 'COMPLETED'
  readonly plannedArrival?: string
  readonly actualArrival?: string
  readonly deadline?: string
  readonly plannedStatus?: 'OK' | 'AT_RISK' | 'MISSED'
  readonly eta?: string
  readonly etaStatus?: 'OK' | 'AT_RISK' | 'MISSED'
  readonly contactName?: string
  readonly contactPhone?: string
  readonly packages: readonly DriverTripDetailPackage[]
}

/** Chi tiết đầy đủ chuyến đi cho tài xế. */
export type DriverTripDetail = {
  readonly id: string
  readonly code: string
  readonly name?: string
  readonly status: TripStatus
  readonly departureTime?: string
  readonly completedAt?: string
  readonly loadingCompleted?: boolean
  readonly depot: {
    readonly name: string
    readonly address: string
    readonly lat?: number
    readonly lng?: number
  }
  readonly vehicle?: {
    readonly id: string
    readonly name?: string
    readonly licensePlate: string
    readonly maxPayloadKg?: number
    readonly typeName?: string
    readonly innerLengthCm?: number
    readonly innerWidthCm?: number
    readonly innerHeightCm?: number
    readonly maxVolumeM3?: number
  }
  readonly totalStops: number
  readonly totalPackages: number
  readonly totalWeightKg?: number
  readonly dispatcher?: {
    readonly name: string
    readonly phone?: string
  }
  readonly totalDistanceMeters?: number
  readonly totalDurationSeconds?: number
  readonly path?: readonly GeoPoint[]
  readonly stops: readonly DriverTripDetailStop[]
}
