import { api, type ApiClient } from '@/data/http'
import { withStatusCode } from '@/lib/office-backend'
import { readListPage } from '@/lib/paged'

import type { PackageTypesApi } from './package-types-api'
import { packageTypeOf, packageTypeRequest, type PackageTypeDto } from './package-types-dto'
import type { PackageTypeItem } from './package-types-model'

/*
 * Nguồn máy chủ của danh mục loại kiện. Ghi cần `PACKAGE_TYPE_MANAGE` (nhân viên kho). Xoá loại còn kiện, hàng của đơn dùng thì máy chủ
 * trả 409 không kèm mã.
 */

const PATH = '/api/package-types'
const pathOf = (typeId: string) => `${PATH}/${encodeURIComponent(typeId)}`
const GONE = { 404: 'NOT_FOUND' } as const

export function httpPackageTypesApi({ client = api }: { readonly client?: () => ApiClient } = {}): PackageTypesApi {
  return {
    capabilities: { codes: true, rotationAxes: true, topLoadCapacity: true, wholeCentimetres: true },

    fetchTypes: ({ search }, page) =>
      readListPage<PackageTypeDto, PackageTypeItem>(
        client(),
        PATH,
        { search: search.trim() || undefined, sortBy: 'name', sortDir: 'ASC' },
        page,
        packageTypeOf,
      ),

    fetchType: async (typeId) => packageTypeOf(await withStatusCode(client().get<PackageTypeDto>(pathOf(typeId)), GONE)),

    createType: async (fields) => packageTypeOf(await client().post<PackageTypeDto>(PATH, { body: packageTypeRequest(fields) })),

    updateType: async (typeId, fields) =>
      packageTypeOf(await withStatusCode(client().put<PackageTypeDto>(pathOf(typeId), { body: packageTypeRequest(fields) }), GONE)),

    async deleteType(typeId) {
      await withStatusCode(client().delete<unknown>(pathOf(typeId)), { ...GONE, 409: 'PACKAGE_TYPE_STILL_USED' })
    },
  }
}
