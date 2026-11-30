import { api, isApiError, type ApiClient } from '@/data/http'
import { packageItemOf, type PackageDto } from '@/features/packages/packages-http-dto'
import { withStatusCode } from '@/lib/office-backend'
import { readListPage } from '@/lib/paged'

import type { RequirementsApi } from './requirements-api'
import { requirementDetailOf, requirementItemOf, type RequirementDto } from './requirements-http-dto'

/*
 * Nguồn máy chủ của màn Yêu cầu giao (quyền `DELIVERY_READ`): máy chủ tìm bỏ dấu, lọc, sắp theo hạn rồi cắt trang. Danh sách kiện của máy
 * chủ không lọc được theo yêu cầu giao nên kiện của một yêu cầu đọc từng mã, như web.
 */

const path = (requirementId: string) => `/api/delivery-requirements/${encodeURIComponent(requirementId)}`

/** Kiện đã xoá (404) hay không được đọc nữa (403): bỏ dòng đó, không làm hỏng cả danh sách. */
function gone(error: unknown): null {
  if (isApiError(error) && (error.status === 404 || error.status === 403)) return null
  throw error
}

export function httpRequirementsApi({ tripLinks, client = api }: { readonly tripLinks: boolean; readonly client?: () => ApiClient }): RequirementsApi {
  async function readPackage(id: string) {
    const dto = await client().get<PackageDto>(`/api/packages/${encodeURIComponent(id)}`).catch(gone)
    return dto === null ? null : packageItemOf(dto)
  }

  return {
    // Máy chủ không ghi "Đã giao" vào yêu cầu: lọc theo trạng thái đó luôn rỗng, nên không có ô
    capabilities: { statuses: ['PENDING', 'ASSIGNED', 'IN_TRIP', 'PARTIAL'], tripLinks },

    fetchRequirements: ({ search, status, priority }, page) =>
      readListPage<RequirementDto, ReturnType<typeof requirementItemOf>>(
        client(),
        '/api/delivery-requirements',
        {
          search: search.trim() || undefined,
          status: status ?? undefined,
          priority: priority ?? undefined,
          sortBy: 'deadline',
          sortDir: 'ASC',
        },
        page,
        requirementItemOf,
      ),

    async fetchRequirement(requirementId) {
      return requirementDetailOf(await withStatusCode(client().get<RequirementDto>(path(requirementId)), { 404: 'NOT_FOUND' }))
    },

    async fetchRequirementPackages(packageIds) {
      const items = await Promise.all(packageIds.map(readPackage))
      return items.flatMap((item) => item ?? [])
    },
  }
}
