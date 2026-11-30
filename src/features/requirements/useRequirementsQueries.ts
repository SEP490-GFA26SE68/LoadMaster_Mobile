import { useQuery } from '@tanstack/react-query'

import { useInfiniteList } from '@/lib/useInfiniteList'

import { fetchRequirement, fetchRequirementPackages, fetchRequirements, requirementsCapabilities } from './requirements-api'
import type { RequirementFilters, RequirementsCapabilities } from './requirements-model'

/** Yêu cầu giao đổi theo việc của điều phối viên và kho ở máy khác: đọc lại mỗi lần mở. */
const KEY = 'requirements'

/** Số kiện đọc mỗi lượt ở chi tiết yêu cầu giao: máy chủ đọc từng kiện một. */
const PACKAGE_BATCH = 10

const NO_CAPABILITIES: RequirementsCapabilities = { statuses: [], tripLinks: false }

/** Việc màn làm được với nguồn đang dùng; nguồn chưa nối (`HTTP_NOT_WIRED`) là không làm được gì. */
export function useRequirementsCapabilities(): RequirementsCapabilities {
  try {
    return requirementsCapabilities()
  } catch {
    return NO_CAPABILITIES
  }
}

export function useRequirements(filters: RequirementFilters) {
  return useInfiniteList([KEY, 'list', filters], (page) => fetchRequirements(filters, page))
}

export function useRequirement(requirementId: string) {
  return useQuery({ queryKey: [KEY, 'detail', requirementId], queryFn: () => fetchRequirement(requirementId), staleTime: 0 })
}

/** Kiện của một yêu cầu, đọc từng lô; khoá mang danh sách mã nên kho bỏ kiện là đọc lại từ đầu. */
export function useRequirementPackages(requirementId: string, packageIds: readonly string[]) {
  return useInfiniteList([KEY, 'packages', requirementId, packageIds], async (page) => {
    const start = page * PACKAGE_BATCH
    const end = start + PACKAGE_BATCH
    return {
      items: await fetchRequirementPackages(packageIds.slice(start, end)),
      nextPage: end < packageIds.length ? page + 1 : null,
    }
  })
}
