/**
 * Hàm → endpoint backend; mỗi nguồn là một adapter (`requirements-mock.ts` kho mẫu, `requirements-http.ts` backend). Chỉ đọc.
 *   fetchRequirements          GET   /api/delivery-requirements
 *   fetchRequirement           GET   /api/delivery-requirements/{id}
 *   fetchRequirementPackages   GET   /api/packages/{id} (mỗi kiện một lượt)
 */
import { createAdapter } from '@/data/adapter'
import { dataConfig } from '@/data/config'
import type { PackageItem } from '@/features/packages/packages-model'
import type { ListPage } from '@/lib/paged'

import { httpRequirementsApi } from './requirements-http'
import { mockRequirementsApi } from './requirements-mock'
import type { RequirementDetail, RequirementFilters, RequirementItem, RequirementsCapabilities } from './requirements-model'

/** Hợp đồng dữ liệu của màn Yêu cầu giao: yêu cầu của công ty người đang đăng nhập, hạn gần nhất trước. */
export type RequirementsApi = {
  readonly capabilities: RequirementsCapabilities
  fetchRequirements(filters: RequirementFilters, page: number): Promise<ListPage<RequirementItem>>
  fetchRequirement(requirementId: string): Promise<RequirementDetail>
  /** Kiện theo mã; kiện không đọc được nữa (đã xoá, đã huỷ) thì bỏ. */
  fetchRequirementPackages(packageIds: readonly string[]): Promise<readonly PackageItem[]>
}

const tripsSource = dataConfig.sources.trips

const adapter = createAdapter<RequirementsApi>('requirements', {
  mock: () => mockRequirementsApi({ tripLinks: tripsSource === 'mock' }),
  http: () => httpRequirementsApi({ tripLinks: tripsSource === 'http' }),
})

/** Việc màn Yêu cầu giao làm được với nguồn đang dùng. */
export function requirementsCapabilities(): RequirementsCapabilities {
  return adapter().capabilities
}

// GET /api/delivery-requirements
export function fetchRequirements(filters: RequirementFilters, page: number): Promise<ListPage<RequirementItem>> {
  return adapter().fetchRequirements(filters, page)
}

// GET /api/delivery-requirements/{id}
export function fetchRequirement(requirementId: string): Promise<RequirementDetail> {
  return adapter().fetchRequirement(requirementId)
}

// GET /api/packages/{id}
export function fetchRequirementPackages(packageIds: readonly string[]): Promise<readonly PackageItem[]> {
  return adapter().fetchRequirementPackages(packageIds)
}
