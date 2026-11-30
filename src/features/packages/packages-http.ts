import { api, ApiError, type ApiClient } from '@/data/http'
import type { PackageStatus } from '@/lib/mock-db'
import { withStatusCode } from '@/lib/office-backend'
import { readListPage } from '@/lib/paged'

import type { PackagesApi } from './packages-api'
import { PACKAGE_STATUS_OF, packageDetailOf, packageItemOf, type PackageDto } from './packages-http-dto'
import { packageHistoryLineOf, type PackageAuditDto } from './packages-history-dto'
import type { PackageItem } from './packages-model'

/*
 * Nguồn máy chủ của Kho kiện (`ROLE_MANAGER` đọc được danh sách, một kiện và lịch sử): máy chủ tìm bỏ dấu, lọc theo trạng thái, loại hàng,
 * sắp rồi cắt trang. Không lọc theo cờ và không trả chuyến: lượt quét mã QR — chỗ duy nhất có chuyến — không cho vai trò này.
 */

const path = (packageId: string) => `/api/packages/${encodeURIComponent(packageId)}`

/** Mã trạng thái của máy chủ theo trạng thái của app. */
const BACKEND_STATUS = new Map(Object.entries(PACKAGE_STATUS_OF).map(([code, status]) => [status, code] as const))

const STATUSES: readonly PackageStatus[] = [...BACKEND_STATUS.keys()]

type Options = { readonly requirementLinks: boolean; readonly client?: () => ApiClient }

export function httpPackagesApi({ requirementLinks, client = api }: Options): PackagesApi {
  return {
    capabilities: { statuses: STATUSES, flags: [], tripLinks: false, requirementLinks },

    fetchPackages: ({ search, status, handlingClass }, page) =>
      readListPage<PackageDto, PackageItem>(
        client(),
        '/api/packages',
        {
          search: search.trim() || undefined,
          status: status === null ? undefined : BACKEND_STATUS.get(status),
          handlingClass: handlingClass ?? undefined,
          sortBy: 'id',
          sortDir: 'DESC',
        },
        page,
        packageItemOf,
      ),

    async fetchPackage(packageId) {
      const detail = packageDetailOf(await withStatusCode(client().get<PackageDto>(path(packageId)), { 404: 'NOT_FOUND' }))
      if (detail === null) throw new ApiError('NOT_FOUND')
      return detail
    },

    async fetchPackageHistory(packageId) {
      const rows = await withStatusCode(client().get<readonly PackageAuditDto[] | null>(`${path(packageId)}/history`), { 404: 'NOT_FOUND' })
      return (rows ?? []).map(packageHistoryLineOf)
    },
  }
}
