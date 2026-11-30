import { getMockDb } from '@/data/mock-db'
import { matchesQuery } from '@/lib/list-filter'
import { MockDbError, PACKAGE_FLAGS, PACKAGE_STATUSES, type MockDb, type Package } from '@/lib/mock-db'
import { slicePage } from '@/lib/paged'

import type { PackagesApi } from './packages-api'
import { packageItemFromStore, type PackageTrip } from './packages-model'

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

export function mockPackagesApi(links: { readonly tripLinks: boolean; readonly requirementLinks: boolean }): PackagesApi {
  return {
    capabilities: { statuses: PACKAGE_STATUSES, flags: PACKAGE_FLAGS, ...links },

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
      return { ...packageItemFromStore(pkg, typeOf(pkg)), qrToken: pkg.qrToken, barcode: null, note: null, trip: await tripOf(db, pkg) }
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
  }
}
