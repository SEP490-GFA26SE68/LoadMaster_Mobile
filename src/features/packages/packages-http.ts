import { api, ApiError, type ApiClient } from '@/data/http'
import type { PackageStatus } from '@/lib/mock-db'
import { readAllPages, withStatusCode } from '@/lib/office-backend'
import { readListPage } from '@/lib/paged'

import type { PackagesApi } from './packages-api'
import { PACKAGE_STATUS_OF, packageDetailOf, packageItemOf, type PackageDto } from './packages-http-dto'
import { packageHistoryLineOf, type PackageAuditDto } from './packages-history-dto'
import type { PackageItem } from './packages-model'
import {
  createRequest,
  packageTypeOptionOf,
  pendingRequirementOf,
  updateRequest,
  type PackageTypeOptionDto,
  type PendingRequirementDto,
} from './packages-write-dto'

/*
 * Nguồn máy chủ của Kho kiện (`ROLE_MANAGER`, `ROLE_WAREHOUSE_WORKER` đọc được danh sách, một kiện và lịch sử; thêm, sửa, nhãn là của
 * nhân viên kho): máy chủ tìm bỏ dấu, lọc theo trạng thái, loại hàng, sắp rồi cắt trang. Không lọc theo cờ và không trả chuyến của kiện ở
 * các lượt đọc này.
 */

const path = (packageId: string) => `/api/packages/${encodeURIComponent(packageId)}`

/** Mã trạng thái của máy chủ theo trạng thái của app. */
const BACKEND_STATUS = new Map(Object.entries(PACKAGE_STATUS_OF).map(([code, status]) => [status, code] as const))

const STATUSES: readonly PackageStatus[] = [...BACKEND_STATUS.keys()]

/** Máy chủ từ chối sửa kiện đã lên xe, đã giao, hoàn trả. */
const EDITABLE: readonly PackageStatus[] = ['IMPORTED', 'ASSIGNED']

const present = <T>(value: T | null): value is T => value !== null

type Options = { readonly requirementLinks: boolean; readonly client?: () => ApiClient }

export function httpPackagesApi({ requirementLinks, client = api }: Options): PackagesApi {
  return {
    capabilities: {
      statuses: STATUSES,
      flags: [],
      tripLinks: false,
      requirementLinks,
      requiresRequirement: true,
      cargoNotes: true,
      labels: true,
      editableStatuses: EDITABLE,
    },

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

    async fetchTypeOptions() {
      return (await readAllPages<PackageTypeOptionDto>(client(), '/api/package-types')).map(packageTypeOptionOf)
    },

    async fetchPendingRequirements() {
      const rows = await readAllPages<PendingRequirementDto>(client(), '/api/delivery-requirements', { status: 'PENDING' })
      return rows.map(pendingRequirementOf).filter(present)
    },

    async createPackages(input) {
      const rows = await client().post<readonly PackageDto[] | null>('/api/packages/batch', { body: createRequest(input) })
      return (rows ?? []).map(packageItemOf).filter(present)
    },

    async updatePackage(packageId, fields) {
      const current = await withStatusCode(client().get<PackageDto>(path(packageId)), { 404: 'NOT_FOUND' })
      if (!EDITABLE.some((status) => status === packageItemOf(current)?.status)) throw new ApiError('PACKAGE_NOT_EDITABLE')
      const request = client().put<PackageDto>(path(packageId), { body: updateRequest(fields, current.orderId ?? null) })
      const item = packageItemOf(await withStatusCode(request, { 400: 'PACKAGE_NOT_EDITABLE', 404: 'NOT_FOUND' }))
      if (item === null) throw new ApiError('NOT_FOUND')
      return item
    },

    fetchLabels: (packageIds) => client().download('/api/packages/export/labels', { method: 'POST', body: { packageIds: packageIds.map(Number) } }),

    fetchTripLabels: (tripId) => client().download(`/api/packages/export/labels/trip/${encodeURIComponent(tripId)}`),
  }
}
