import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useInfiniteList } from '@/lib/useInfiniteList'

import {
  createPackages,
  fetchPackage,
  fetchPackageHistory,
  fetchPackages,
  fetchPendingRequirements,
  fetchTypeOptions,
  packagesCapabilities,
  updatePackage,
} from './packages-api'
import type { PackageFields, PackageFilters, PackagesCapabilities } from './packages-model'

/** Gốc khoá chung với Tra cứu kiện: việc của kho đổi kiện thì mọi màn đọc kiện đọc lại. */
const KEY = 'packages'
/** Thêm, sửa kiện đổi số kiện của yêu cầu giao. */
const REQUIREMENTS_KEY = 'requirements'

const NO_CAPABILITIES: PackagesCapabilities = {
  statuses: [],
  flags: [],
  tripLinks: false,
  requirementLinks: false,
  requiresRequirement: false,
  cargoNotes: false,
  labels: false,
  editableStatuses: [],
}

/** Việc màn làm được với nguồn đang dùng; nguồn chưa nối (`HTTP_NOT_WIRED`) là không làm được gì. */
export function usePackagesCapabilities(): PackagesCapabilities {
  try {
    return packagesCapabilities()
  } catch {
    return NO_CAPABILITIES
  }
}

export function usePackages(filters: PackageFilters) {
  return useInfiniteList([KEY, 'list', filters], (page) => fetchPackages(filters, page))
}

export function usePackage(packageId: string) {
  return useQuery({ queryKey: [KEY, 'detail', packageId], queryFn: () => fetchPackage(packageId), staleTime: 0 })
}

export function usePackageHistory(packageId: string) {
  return useQuery({ queryKey: [KEY, 'history', packageId], queryFn: () => fetchPackageHistory(packageId), staleTime: 0 })
}

/** Loại kiện trong ô chọn của form. */
export function usePackageTypeOptions() {
  return useQuery({ queryKey: [KEY, 'type-options'], queryFn: fetchTypeOptions })
}

/** Yêu cầu giao kiện mới có thể thuộc về; chỉ hỏi khi nguồn bắt buộc chọn. */
export function usePendingRequirements(enabled: boolean) {
  return useQuery({ queryKey: [KEY, 'pending-requirements'], queryFn: fetchPendingRequirements, enabled, staleTime: 0 })
}

export function useCreatePackages() {
  const settled = useRefreshPackages()
  return useMutation({ mutationFn: createPackages, onSettled: settled })
}

export function useUpdatePackage(packageId: string) {
  const settled = useRefreshPackages()
  return useMutation({ mutationFn: (fields: PackageFields) => updatePackage(packageId, fields), onSettled: settled })
}

function useRefreshPackages() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: [KEY] })
    void queryClient.invalidateQueries({ queryKey: [REQUIREMENTS_KEY] })
  }
}
