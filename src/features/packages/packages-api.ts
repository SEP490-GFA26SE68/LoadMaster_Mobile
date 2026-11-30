/**
 * Hàm → endpoint backend của Kho kiện; mỗi nguồn là một adapter (`packages-mock.ts` kho mẫu, `packages-http.ts` backend). Chỉ đọc.
 *   fetchPackages         GET   /api/packages
 *   fetchPackage          GET   /api/packages/{id}
 *   fetchPackageHistory   GET   /api/packages/{id}/history
 */
import { createAdapter } from '@/data/adapter'
import { dataConfig } from '@/data/config'
import type { ListPage } from '@/lib/paged'

import { httpPackagesApi } from './packages-http'
import { mockPackagesApi } from './packages-mock'
import type { PackageDetail, PackageFilters, PackageHistoryLine, PackageItem, PackagesCapabilities } from './packages-model'

/** Hợp đồng dữ liệu của màn Kho kiện: kiện của công ty người đang đăng nhập, mới nhất trước. */
export type PackagesApi = {
  readonly capabilities: PackagesCapabilities
  fetchPackages(filters: PackageFilters, page: number): Promise<ListPage<PackageItem>>
  fetchPackage(packageId: string): Promise<PackageDetail>
  /** Mới nhất trước. */
  fetchPackageHistory(packageId: string): Promise<readonly PackageHistoryLine[]>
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
