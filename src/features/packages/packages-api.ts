/**
 * Hàm → endpoint backend của Kho kiện; mỗi nguồn là một adapter (`packages-mock.ts` kho mẫu, `packages-http.ts` backend).
 *   fetchPackages              GET    /api/packages
 *   fetchPackage               GET    /api/packages/{id}
 *   fetchPackageHistory        GET    /api/packages/{id}/history
 *   fetchTypeOptions           GET    /api/package-types
 *   fetchPendingRequirements   GET    /api/delivery-requirements?status=PENDING
 *   createPackages             POST   /api/packages/batch
 *   updatePackage              PUT    /api/packages/{id}
 *   fetchLabels                POST   /api/packages/export/labels
 *   fetchTripLabels            GET    /api/packages/export/labels/trip/{tripId}
 */
import { createAdapter } from '@/data/adapter'
import { dataConfig } from '@/data/config'
import type { ListPage } from '@/lib/paged'

import { httpPackagesApi } from './packages-http'
import { mockPackagesApi } from './packages-mock'
import type {
  NewPackages,
  PackageDetail,
  PackageFields,
  PackageFilters,
  PackageHistoryLine,
  PackageItem,
  PackagesCapabilities,
  PackageTypeOption,
  PendingRequirement,
} from './packages-model'

/** Hợp đồng dữ liệu của màn Kho kiện: kiện của công ty người đang đăng nhập, mới nhất trước. */
export type PackagesApi = {
  readonly capabilities: PackagesCapabilities
  fetchPackages(filters: PackageFilters, page: number): Promise<ListPage<PackageItem>>
  fetchPackage(packageId: string): Promise<PackageDetail>
  /** Mới nhất trước. */
  fetchPackageHistory(packageId: string): Promise<readonly PackageHistoryLine[]>
  fetchTypeOptions(): Promise<readonly PackageTypeOption[]>
  fetchPendingRequirements(): Promise<readonly PendingRequirement[]>
  /** Các kiện vừa tạo, theo thứ tự mã. */
  createPackages(input: NewPackages): Promise<readonly PackageItem[]>
  updatePackage(packageId: string, fields: PackageFields): Promise<PackageItem>
  /** Tệp PDF nhãn của các kiện (tối đa `MAX_LABELS`). */
  fetchLabels(packageIds: readonly string[]): Promise<Uint8Array>
  /** Tệp PDF nhãn của mọi kiện chuyến đang giữ. */
  fetchTripLabels(tripId: string): Promise<Uint8Array>
}

const { trips, requirements } = dataConfig.sources

const adapter = createAdapter<PackagesApi>('packages', {
  mock: () => mockPackagesApi({ tripLinks: trips === 'mock', requirementLinks: requirements === 'mock' }),
  http: () => httpPackagesApi({ requirementLinks: requirements === 'http' }),
})

/** Việc màn Kho kiện làm được với nguồn đang dùng. */
export function packagesCapabilities(): PackagesCapabilities {
  return adapter().capabilities
}

// GET /api/packages
export function fetchPackages(filters: PackageFilters, page: number): Promise<ListPage<PackageItem>> {
  return adapter().fetchPackages(filters, page)
}

// GET /api/packages/{id}
export function fetchPackage(packageId: string): Promise<PackageDetail> {
  return adapter().fetchPackage(packageId)
}

// GET /api/packages/{id}/history
export function fetchPackageHistory(packageId: string): Promise<readonly PackageHistoryLine[]> {
  return adapter().fetchPackageHistory(packageId)
}

// GET /api/package-types
export function fetchTypeOptions(): Promise<readonly PackageTypeOption[]> {
  return adapter().fetchTypeOptions()
}

// GET /api/delivery-requirements?status=PENDING
export function fetchPendingRequirements(): Promise<readonly PendingRequirement[]> {
  return adapter().fetchPendingRequirements()
}

// POST /api/packages/batch
export function createPackages(input: NewPackages): Promise<readonly PackageItem[]> {
  return adapter().createPackages(input)
}

// PUT /api/packages/{id}
export function updatePackage(packageId: string, fields: PackageFields): Promise<PackageItem> {
  return adapter().updatePackage(packageId, fields)
}

// POST /api/packages/export/labels
export function fetchLabels(packageIds: readonly string[]): Promise<Uint8Array> {
  return adapter().fetchLabels(packageIds)
}

// GET /api/packages/export/labels/trip/{tripId}
export function fetchTripLabels(tripId: string): Promise<Uint8Array> {
  return adapter().fetchTripLabels(tripId)
}
