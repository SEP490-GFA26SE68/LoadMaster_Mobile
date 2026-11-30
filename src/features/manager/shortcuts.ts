import type { Href } from 'expo-router'
import { ClipboardList, Hand, Package, Truck, Warehouse, type LucideIcon } from 'lucide-react-native'

import type { Permission } from '@/features/auth/permissions'
import { WAREHOUSE_LIST } from '@/features/company-warehouses/company-warehouse-routes'
import { companyWarehousesCapabilities } from '@/features/company-warehouses/company-warehouses-api'
import { FLEET_LIST } from '@/features/fleet/fleet-routes'
import { PACKAGE_LIST } from '@/features/packages/package-routes'
import { REQUIREMENT_LIST } from '@/features/requirements/requirement-routes'
import { tripClaimsAvailable } from '@/features/trips/claims/trip-claims-api'
import { TRIP_CLAIMS } from '@/features/trips/trip-routes'
import type { overview } from '@/lib/i18n/vi/overview'

/** Một ô của lưới lối tắt ở tab Tổng quan. */
export type Shortcut = {
  /** Nhãn ở `overview.shortcuts`. */
  readonly label: keyof (typeof overview)['shortcuts']
  readonly href: Href
  readonly icon: LucideIcon
  readonly permission: Permission
  /** Nguồn dữ liệu đang dùng có màn này không (`capabilities` của feature); vắng: nguồn nào cũng có. */
  readonly available?: () => boolean
}

/**
 * Lối tắt của quản lý công ty tới các màn mở chồng lên tab Tổng quan, theo thứ tự hiện ra. Thêm màn: một dòng ở đây, nhãn ở
 * `overview.shortcuts`, và route nằm sau cổng của nó ở `src/app/(app)/_layout.tsx`.
 */
export const SHORTCUTS: readonly Shortcut[] = [
  { label: 'requirements', href: REQUIREMENT_LIST, icon: ClipboardList, permission: 'requirements.view' },
  { label: 'fleet', href: FLEET_LIST, icon: Truck, permission: 'fleet.view' },
  {
    label: 'warehouses',
    href: WAREHOUSE_LIST,
    icon: Warehouse,
    permission: 'companyWarehouses.manage',
    available: () => companyWarehousesCapabilities().warehouses,
  },
  { label: 'packages', href: PACKAGE_LIST, icon: Package, permission: 'packages.view' },
  { label: 'tripClaims', href: TRIP_CLAIMS, icon: Hand, permission: 'trips.view', available: tripClaimsAvailable },
]

/** Ô vẽ được: người xem có quyền và nguồn có màn đó. Nguồn chưa nối (`HTTP_NOT_WIRED`) là không có. */
export function visibleShortcuts(
  shortcuts: readonly Shortcut[],
  can: (permission: Permission) => boolean,
): readonly Shortcut[] {
  return shortcuts.filter(({ permission, available }) => {
    if (!can(permission)) return false
    try {
      return available?.() ?? true
    } catch {
      return false
    }
  })
}
