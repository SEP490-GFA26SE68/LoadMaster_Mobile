import type { HandlingClass } from '@/domain/models'
import type {
  DELIVERY_ISSUE_KINDS,
  ManualConfirmReason,
  Package,
  PackageFlag,
  PackageSource,
  PackageStatus,
  PackageType,
  ShortageDecision,
  VerifyContext,
} from '@/lib/mock-db'

/** Tìm và lọc của danh sách kiện; `null` là mọi giá trị. */
export type PackageFilters = {
  readonly search: string
  readonly status: PackageStatus | null
  readonly handlingClass: HandlingClass | null
  readonly flag: PackageFlag | null
}

/** Một kiện của kho kiện như các màn chỉ xem cần: cm, kg, mã là chuỗi. */
export type PackageItem = {
  readonly id: string
  /** Mã của bên gửi; bên gửi không đặt thì là mã của kho. */
  readonly packageCode: string
  /** Tên hàng; máy chủ để trống hay kho mẫu không có thì `null`. */
  readonly name: string | null
  readonly lengthCm: number
  readonly widthCm: number
  readonly heightCm: number
  readonly weightKg: number
  readonly handlingClass: HandlingClass
  /** Rỗng: chưa khai điểm đến. */
  readonly destination: string
  readonly status: PackageStatus
  readonly flags: readonly PackageFlag[]
  readonly typeName: string | null
  readonly customerName: string | null
  /** Yêu cầu giao đang giữ kiện. */
  readonly requirementId: string | null
}

/** Chuyến đang giữ kiện; điểm giao đánh số theo thứ tự của chuyến, điểm đầu là 1. */
export type PackageTrip = {
  readonly id: string
  readonly name: string
  readonly stop: { readonly number: number; readonly name: string } | null
}

export type PackageDetail = PackageItem & {
  readonly qrToken: string | null
  readonly barcode: string | null
  readonly note: string | null
  /** `null`: chưa vào chuyến nào; vắng: nguồn không trả chuyến của kiện. */
  readonly trip?: PackageTrip | null
}

/** Việc nhật ký máy chủ ghi về một kiện mà app có câu (`companyPackages.history.actions`). */
export const HISTORY_ACTIONS = [
  'WAREHOUSE_STAGED',
  'WAREHOUSE_CONFIRM',
  'DEVIATION_RECORDED',
  'STAGING_SHORTAGE_REPORTED',
  'STAGING_SHORTAGE_RESOLVED',
  'LOADING_DAMAGE_REPORTED',
  'PACKAGE_FOUND',
  'PACKAGE_FLAG_CLEARED',
  'MANUAL_CONFIRM_REQUESTED',
  'MANUAL_CONFIRM_APPROVED',
  'MANUAL_CONFIRM_REJECTED',
  'DRIVER_UNLOAD',
  'DELIVERY_ISSUE_REPORTED',
] as const
export type HistoryAction = (typeof HISTORY_ACTIONS)[number]

/** Kiện hỏng lúc xếp: bỏ lại kho và xếp tiếp, hay chuyến quay về lập kế hoạch. */
export const DAMAGE_OUTCOMES = ['LEFT_OUT', 'REPLANNED'] as const

/** Chi tiết của một việc: mã app có nhãn, hoặc chữ người dùng nhập (`reason`). */
export type HistoryDetail =
  | { readonly kind: 'decision'; readonly value: ShortageDecision }
  | { readonly kind: 'outcome'; readonly value: (typeof DAMAGE_OUTCOMES)[number] }
  | { readonly kind: 'issue'; readonly value: (typeof DELIVERY_ISSUE_KINDS)[number] }
  | { readonly kind: 'step'; readonly value: VerifyContext }
  | { readonly kind: 'manualReason'; readonly value: ManualConfirmReason }
  | { readonly kind: 'flag'; readonly value: PackageFlag }
  | { readonly kind: 'reason'; readonly value: string }

/** Một dòng lịch sử kiện, mới nhất trước: mốc kho mẫu đã ghi, hoặc việc trong nhật ký máy chủ (`action` `null` là việc app chưa có câu). */
export type PackageHistoryLine = { readonly id: string; readonly at: string; readonly actorName: string | null } & (
  | { readonly kind: 'created'; readonly source: PackageSource }
  | { readonly kind: 'status'; readonly from: PackageStatus; readonly to: PackageStatus; readonly tripId?: string }
  | { readonly kind: 'flagged' | 'flagCleared'; readonly flag: PackageFlag }
  | { readonly kind: 'action'; readonly action: HistoryAction | null; readonly details: readonly HistoryDetail[] }
)

/** Việc màn Kho kiện làm được với nguồn đang dùng. */
export type PackagesCapabilities = {
  /** Trạng thái lọc được. */
  readonly statuses: readonly PackageStatus[]
  /** Cờ lọc được; rỗng thì màn không có ô lọc cờ. */
  readonly flags: readonly PackageFlag[]
  /** Màn chuyến, màn yêu cầu giao đọc cùng nguồn: mở được từ chi tiết kiện. */
  readonly tripLinks: boolean
  readonly requirementLinks: boolean
}

/** Kiện của kho mẫu → kiện của màn. */
export function packageItemFromStore(pkg: Package, type: Pick<PackageType, 'name'> | undefined): PackageItem {
  return {
    id: pkg.id,
    packageCode: pkg.packageCode,
    name: null,
    lengthCm: pkg.lengthCm,
    widthCm: pkg.widthCm,
    heightCm: pkg.heightCm,
    weightKg: pkg.weightKg,
    handlingClass: pkg.handlingClass,
    destination: pkg.destination,
    status: pkg.status,
    flags: pkg.flags,
    typeName: type?.name ?? null,
    customerName: null,
    requirementId: pkg.requirementId ?? null,
  }
}
