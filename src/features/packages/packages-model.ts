import type { HandlingClass } from '@/domain/models'
import type { Package, PackageFlag, PackageStatus, PackageType } from '@/lib/mock-db'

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
