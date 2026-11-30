import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useInfiniteList } from '@/lib/useInfiniteList'

import { createType, deleteType, fetchType, fetchTypes, packageTypesCapabilities, updateType } from './package-types-api'
import type { PackageTypeFields, PackageTypeFilters, PackageTypesCapabilities } from './package-types-model'

/** Dưới gốc khoá của kiện: ô chọn loại ở form kiện và chi tiết kiện đọc lại theo danh mục. */
const ROOT = 'packages'
const KEY = [ROOT, 'types'] as const

const NO_CAPABILITIES: PackageTypesCapabilities = { codes: false, rotationAxes: false, topLoadCapacity: false, wholeCentimetres: false }

/** Trường nguồn đang dùng có; nguồn chưa nối (`HTTP_NOT_WIRED`) là không có trường riêng nào. */
export function usePackageTypesCapabilities(): PackageTypesCapabilities {
  try {
    return packageTypesCapabilities()
  } catch {
    return NO_CAPABILITIES
  }
}

export function usePackageTypes(filters: PackageTypeFilters) {
  return useInfiniteList([...KEY, 'list', filters], (page) => fetchTypes(filters, page))
}

export function usePackageType(typeId: string) {
  return useQuery({ queryKey: [...KEY, 'detail', typeId], queryFn: () => fetchType(typeId), staleTime: 0 })
}

export function useCreatePackageType() {
  const onSettled = useRefresh()
  return useMutation({ mutationFn: (fields: PackageTypeFields) => createType(fields), onSettled })
}

export function useUpdatePackageType(typeId: string) {
  const onSettled = useRefresh()
  return useMutation({ mutationFn: (fields: PackageTypeFields) => updateType(typeId, fields), onSettled })
}

export function useDeletePackageType(typeId: string) {
  const onSettled = useRefresh()
  return useMutation({ mutationFn: () => deleteType(typeId), onSettled })
}

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: [ROOT] })
  }
}
