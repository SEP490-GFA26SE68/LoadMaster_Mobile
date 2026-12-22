import { getMockDb } from '@/data/mock-db'
import { matchesQuery } from '@/lib/list-filter'
import { MockDbError, specFieldsOf, type MockDb, type PackageType, type PackageTypeInput } from '@/lib/mock-db'
import { slicePage } from '@/lib/paged'

import type { PackageTypesApi } from './package-types-api'
import type { PackageTypeFields, PackageTypeItem } from './package-types-model'

/* Nguồn kho mẫu của danh mục loại kiện: kho chỉ trả loại của công ty người đang đăng nhập; không có phiên thì từ chối. */

function sessionDb(): MockDb {
  const db = getMockDb()
  if (!db.sessionUser()) throw new MockDbError('NOT_SIGNED_IN', {})
  return db
}

/** Tải trên từ mức này trở lên, kho mẫu coi là không giới hạn. */
const UNLIMITED_TOP_LOAD_KG = 50_000

const itemOf = (type: PackageType): PackageTypeItem => ({
  id: type.id,
  code: null,
  name: type.name,
  lengthCm: type.lengthCm,
  widthCm: type.widthCm,
  heightCm: type.heightCm,
  weightKg: type.weightKg,
  maxStackWeightKg: type.maxStackWeightKg >= UNLIMITED_TOP_LOAD_KG ? null : type.maxStackWeightKg,
  fragile: type.fragile,
  rotationAllowed: type.rotationAllowed,
  axes: null,
})

/**
 * Luật xếp kho lưu chi tiết hơn form: hướng đặt, mức dễ vỡ, giữ thẳng đứng, số lớp. Sửa loại thì luật nào form không đổi giữ nguyên số
 * đang lưu, để lưu lại một loại không làm nghèo dữ liệu của nó.
 */
function inputOf(fields: PackageTypeFields, saved: PackageType | null): PackageTypeInput {
  const { name, lengthCm, widthCm, heightCm, weightKg, rotationAllowed, fragile } = fields
  const maxStackWeightKg = fields.maxStackWeightKg ?? UNLIMITED_TOP_LOAD_KG
  const keepUpright = saved?.keepUpright ?? false
  const spec = specFieldsOf({ maxStackWeightKg, rotationAllowed, fragile }, { keepUpright })
  const rules =
    saved === null
      ? spec
      : {
          ...(saved.maxStackWeightKg === maxStackWeightKg && saved.fragile === fragile
            ? { maxTopLoadKg: saved.maxTopLoadKg, stackable: saved.stackable }
            : { maxTopLoadKg: spec.maxTopLoadKg, stackable: spec.stackable }),
          allowedOrientations: saved.rotationAllowed === rotationAllowed ? saved.allowedOrientations : spec.allowedOrientations,
          fragilityLevel: saved.fragile === fragile ? saved.fragilityLevel : spec.fragilityLevel,
        }
  return {
    name: name.trim(),
    lengthCm,
    widthCm,
    heightCm,
    weightKg,
    keepUpright,
    ...rules,
    ...(saved?.maxStackCount === undefined ? {} : { maxStackCount: saved.maxStackCount }),
  }
}

export function mockPackageTypesApi(): PackageTypesApi {
  return {
    capabilities: { codes: false, rotationAxes: false, wholeCentimetres: false },

    async fetchTypes({ search }, page) {
      const types = (await sessionDb().listPackageTypes())
        .filter((type) => matchesQuery([type.id, type.name], search))
        .toSorted((a, b) => a.name.localeCompare(b.name, 'vi'))
      const { items, nextPage } = slicePage(types, page)
      return { items: items.map(itemOf), nextPage }
    },

    fetchType: async (typeId) => itemOf(await sessionDb().getPackageType(typeId)),

    createType: async (fields) => itemOf(await sessionDb().createPackageType(inputOf(fields, null))),

    async updateType(typeId, fields) {
      const db = sessionDb()
      return itemOf(await db.updatePackageType(typeId, inputOf(fields, await db.getPackageType(typeId))))
    },

    async deleteType(typeId) {
      await sessionDb().deletePackageType(typeId)
    },
  }
}
