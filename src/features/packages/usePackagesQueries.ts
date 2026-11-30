import { useQuery } from '@tanstack/react-query'

import { useInfiniteList } from '@/lib/useInfiniteList'

import { fetchPackage, fetchPackageHistory, fetchPackages, packagesCapabilities } from './packages-api'
import type { PackageFilters, PackagesCapabilities } from './packages-model'

/** Gốc khoá chung với Tra cứu kiện: việc của kho đổi kiện thì mọi màn đọc kiện đọc lại. */
const KEY = 'packages'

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
