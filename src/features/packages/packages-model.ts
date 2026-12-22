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

/** Một kiện của kho kiện như các màn cần: cm, kg, mã là chuỗi. */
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

/** Máy chủ giữ mức dễ vỡ 0–5: từ mức này là hàng dễ vỡ, không đặt gì lên trên (như web). Form chỉ hỏi có / không và gửi 3 hoặc 0. */
export const FRAGILE_LEVEL_MIN = 3

/** Luật xếp đang lưu của riêng kiện, đúng như máy chủ giữ; `null` là chưa khai. Form đọc và sửa qua `package-form.ts`. */
export type PackageRules = {
  readonly uprightOnly: boolean | null
  /** Luật cũ, form không còn hỏi: `false` nghĩa là không đặt gì lên trên, dù còn lưu tải trên. */
  readonly stackable: boolean | null
  readonly fragilityLevel: number | null
  readonly maxTopLoadKg: number | null
}

/** Luật xếp form gửi đi. Lúc sửa, `fragile` và `maxTopLoadKg` vắng là máy chủ giữ giá trị đang lưu. */
export type PackageRuleFields = {
  readonly uprightOnly: boolean | null
  readonly fragile?: boolean
  /** `null`: không giới hạn (có loại kiện thì theo loại); 0: không đặt gì lên trên. */
  readonly maxTopLoadKg?: number | null
}

/** Giá trị đã lưu cần xoá: máy chủ coi trường vắng hay `null` là giữ nguyên. */
export type ClearableRule = 'uprightOnly' | 'stackable' | 'maxTopLoadKg'

export type PackageDetail = PackageItem & {
  readonly typeId: string | null
  /** `null`: nguồn không có luật xếp theo kiện. */
  readonly rules: PackageRules | null
  readonly qrToken: string | null
  readonly barcode: string | null
  readonly note: string | null
  /** `null`: chưa vào chuyến nào; vắng: nguồn không trả chuyến của kiện. */
  readonly trip?: PackageTrip | null
}

export type PackageSize = { readonly lengthCm: number; readonly widthCm: number; readonly heightCm: number }

/** Loại kiện trong ô chọn của form; kiện có loại thì lấy kích thước của loại. */
export type PackageTypeOption = PackageSize & {
  readonly id: string
  readonly name: string
  readonly weightKg: number
  readonly fragile: boolean
  /** `null`: không giới hạn. */
  readonly maxStackWeightKg: number | null
}

/** Yêu cầu giao còn chờ và chưa vào chuyến: nơi kiện mới của máy chủ thuộc về. */
export type PendingRequirement = {
  readonly id: string
  readonly customerName: string | null
  readonly destination: string
  readonly deadline: string | null
  /** `null`: bên gửi chưa báo số kiện. */
  readonly expectedCount: number | null
  readonly receivedCount: number
}

/** Trường của kiện form nhập; `size` `null` khi đã chọn loại kiện. */
export type PackageFields = {
  readonly clearFields?: readonly ClearableRule[]
  readonly packageCode: string
  readonly name: string | null
  readonly typeId: string | null
  readonly size: PackageSize | null
  readonly weightKg: number
  readonly handlingClass: HandlingClass
  readonly destination: string
  readonly note: string | null
  readonly rules: PackageRuleFields | null
}

/** Một lần thêm: nhiều hơn một kiện thì mã là `<mã>-001`, `<mã>-002`… */
export type NewPackages = PackageFields & {
  readonly quantity: number
  /** Máy chủ bắt buộc; kho mẫu không dùng. */
  readonly requirementId: string | null
}

/** Giới hạn của một lần thêm và của một tệp nhãn. */
export const MAX_NEW_PACKAGES = 1000
export const MAX_LABELS = 200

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
  /** Kiện mới phải thuộc một yêu cầu giao còn chờ. */
  readonly requiresRequirement: boolean
  /** Kiện có tên hàng, ghi chú và luật xếp riêng. */
  readonly cargoNotes: boolean
  /** Nguồn dựng được tệp nhãn PDF. */
  readonly labels: boolean
  /** Kiện ở trạng thái này sửa được; rỗng thì màn không có nút thêm, sửa. */
  readonly editableStatuses: readonly PackageStatus[]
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
