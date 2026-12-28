import { getMockDb } from '@/data/mock-db'
import { UNLIMITED_TOP_LOAD_KG } from '@/domain/cargo'
import { matchesQuery } from '@/lib/list-filter'
import { MockDbError, PACKAGE_FLAGS, PACKAGE_STATUSES, type MockDb, type Package, type PackageInput, type PackageType } from '@/lib/mock-db'
import { notSupported } from '@/lib/office-backend'
import { slicePage } from '@/lib/paged'

import type { PackagesApi } from './packages-api'
import { packageItemFromStore, type PackageFields, type PackageTrip, type PackageTypeOption } from './packages-model'

/*
 * Nguồn kho mẫu của Kho kiện: kho biết người đang đăng nhập và chỉ trả kiện của công ty người đó. Không có phiên thì kho không lọc gì,
 * nên mọi lệnh đòi phiên trước (`NOT_SIGNED_IN`).
 */

function sessionDb(): MockDb {
  const db = getMockDb()
  if (!db.sessionUser()) throw new MockDbError('NOT_SIGNED_IN', {})
  return db
}

/** Tên loại kiện theo mã, để ghép vào kiện. */
async function typeFinder(db: MockDb) {
  const typeById = new Map((await db.listPackageTypes()).map((type) => [type.id, type]))
  return (pkg: Package) => (pkg.packageTypeId === undefined ? undefined : typeById.get(pkg.packageTypeId))
}

async function tripOf(db: MockDb, pkg: Package): Promise<PackageTrip | null> {
  if (pkg.tripId === undefined) return null
  const trip = await db.getTrip(pkg.tripId)
  const index = trip.stops.findIndex((stop) => stop.id === pkg.stopId)
  const stop = trip.stops[index]
  return { id: trip.id, name: trip.name, stop: stop === undefined ? null : { number: index + 1, name: stop.name } }
}

const typeOptionOf = ({ id, name, lengthCm, widthCm, heightCm, weightKg, fragile, maxStackWeightKg }: PackageType): PackageTypeOption => ({
  id,
  name,
  lengthCm,
  widthCm,
  heightCm,
  weightKg,
  fragile,
  maxStackWeightKg: maxStackWeightKg >= UNLIMITED_TOP_LOAD_KG ? null : maxStackWeightKg,
})

/** Dòng kiện của kho mẫu: có loại thì lấy kích thước của loại, như máy chủ. Kho mẫu không có tên hàng, ghi chú, luật xếp theo kiện. */
async function storeFields(db: MockDb, { packageCode, typeId, size, weightKg, handlingClass, destination }: PackageFields) {
  const { lengthCm, widthCm, heightCm } = typeId === null ? (size ?? { lengthCm: 0, widthCm: 0, heightCm: 0 }) : await db.getPackageType(typeId)
  return { packageCode: packageCode.trim(), lengthCm, widthCm, heightCm, weightKg, handlingClass, destination }
}

export function mockPackagesApi(links: { readonly tripLinks: boolean; readonly requirementLinks: boolean }): PackagesApi {
  return {
    capabilities: {
      statuses: PACKAGE_STATUSES,
      flags: PACKAGE_FLAGS,
      ...links,
      requiresRequirement: false,
      cargoNotes: false,
      labels: false,
      editableStatuses: ['IMPORTED'],
    },

    async fetchPackages({ search, status, handlingClass, flag }, page) {
      const db = sessionDb()
      const [packages, typeOf] = await Promise.all([db.listPackages(), typeFinder(db)])
      const rows = packages
        .toReversed()
        .filter(
          (pkg) =>
            (status === null || pkg.status === status) &&
            (handlingClass === null || pkg.handlingClass === handlingClass) &&
            (flag === null || pkg.flags.includes(flag)) &&
            matchesQuery([pkg.id, pkg.packageCode, pkg.qrToken, pkg.destination, typeOf(pkg)?.name], search),
        )
      const { items, nextPage } = slicePage(rows, page)
      return { items: items.map((pkg) => packageItemFromStore(pkg, typeOf(pkg))), nextPage }
    },

    async fetchPackage(packageId) {
      const db = sessionDb()
      const [pkg, typeOf] = await Promise.all([db.getPackage(packageId), typeFinder(db)])
      return {
        ...packageItemFromStore(pkg, typeOf(pkg)),
        typeId: pkg.packageTypeId ?? null,
        rules: null,
        qrToken: pkg.qrToken,
        barcode: null,
        note: null,
        trip: await tripOf(db, pkg),
      }
    },

    async fetchPackageHistory(packageId) {
      const db = sessionDb()
      const [pkg, names] = await Promise.all([db.getPackage(packageId), db.listAuditNames()])
      const nameById = new Map(names.users.map((user) => [user.id, user.fullName]))
      return pkg.history
        .map(({ actorId, ...entry }, index) => ({
          ...entry,
          id: String(index),
          actorName: actorId === null ? null : (nameById.get(actorId) ?? null),
        }))
        .toReversed()
    },

    fetchTypeOptions: async () => (await sessionDb().listPackageTypes()).map(typeOptionOf),

    fetchPendingRequirements: async () => {
      sessionDb()
      return []
    },

    async createPackages({ quantity, ...input }) {
      const db = sessionDb()
      const fields = await storeFields(db, input)
      const type = input.typeId === null ? {} : { packageTypeId: input.typeId }
      const rows = Array.from({ length: quantity }, (_, index): PackageInput => ({
        ...fields,
        ...type,
        packageCode: quantity === 1 ? fields.packageCode : `${fields.packageCode}-${String(index + 1).padStart(3, '0')}`,
      }))
      const [created, typeOf] = [await db.createPackages(rows), await typeFinder(db)]
      return created.map((pkg) => packageItemFromStore(pkg, typeOf(pkg)))
    },

    async updatePackage(packageId, fields) {
      const db = sessionDb()
      const pkg = await db.updatePackage(packageId, { ...(await storeFields(db, fields)), packageTypeId: fields.typeId })
      return packageItemFromStore(pkg, (await typeFinder(db))(pkg))
    },

    fetchLabels: notSupported,
    fetchTripLabels: notSupported,
  }
}
