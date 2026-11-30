import { getMockDb } from '@/data/mock-db'
import { packageItemFromStore } from '@/features/packages/packages-model'
import { compareText, matchesQuery } from '@/lib/list-filter'
import { MockDbError, REQUIREMENT_STATUSES, requirementStatus, type DeliveryRequirement, type MockDb, type Package } from '@/lib/mock-db'
import { slicePage } from '@/lib/paged'

import type { RequirementsApi } from './requirements-api'
import type { RequirementDetail, RequirementItem } from './requirements-model'

/*
 * Nguồn kho mẫu của màn Yêu cầu giao: kho biết người đang đăng nhập và chỉ trả yêu cầu, kiện của công ty người đó. Không có phiên thì kho
 * không lọc gì, nên mọi lệnh đòi phiên trước (`NOT_SIGNED_IN`).
 */

function sessionDb(): MockDb {
  const db = getMockDb()
  if (!db.sessionUser()) throw new MockDbError('NOT_SIGNED_IN', {})
  return db
}

function membersOf(requirement: DeliveryRequirement, packageById: ReadonlyMap<string, Package>): readonly Package[] {
  return requirement.packageIds.flatMap((id) => packageById.get(id) ?? [])
}

function itemOf(requirement: DeliveryRequirement, members: readonly Package[]): RequirementItem {
  return {
    id: requirement.id,
    destinationName: requirement.destinationName,
    address: requirement.address === requirement.destinationName ? null : requirement.address,
    customerName: requirement.customerName ?? null,
    deadline: requirement.deadline,
    priority: requirement.priority,
    status: requirementStatus(requirement, members),
    packageCount: requirement.packageIds.length,
    tripId: requirement.tripId ?? null,
  }
}

function detailOf(requirement: DeliveryRequirement, members: readonly Package[]): RequirementDetail {
  return {
    ...itemOf(requirement, members),
    note: requirement.note?.trim() || null,
    expectedPackageCount: requirement.expectedPackageCount ?? null,
    droppedPackageCount: members.filter((pkg) => pkg.flags.length > 0).length,
    packageIds: requirement.packageIds,
    createdAt: requirement.createdAt,
  }
}

const packagesById = async (db: MockDb) => new Map((await db.listPackages()).map((pkg) => [pkg.id, pkg]))

export function mockRequirementsApi({ tripLinks }: { readonly tripLinks: boolean }): RequirementsApi {
  return {
    capabilities: { statuses: REQUIREMENT_STATUSES, tripLinks },

    async fetchRequirements({ search, status, priority }, page) {
      const db = sessionDb()
      const [requirements, packageById] = await Promise.all([db.listDeliveryRequirements(), packagesById(db)])
      const rows = requirements
        .filter(({ id, destinationName, address, note, customerName, tripId }) =>
          matchesQuery([id, destinationName, address, note, customerName, tripId], search))
        .map((requirement) => itemOf(requirement, membersOf(requirement, packageById)))
        .filter((item) => (status === null || item.status === status) && (priority === null || item.priority === priority))
        .toSorted((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline) || compareText(a.id, b.id))
      return slicePage(rows, page)
    },

    async fetchRequirement(requirementId) {
      const db = sessionDb()
      const [requirement, packageById] = await Promise.all([db.getDeliveryRequirement(requirementId), packagesById(db)])
      return detailOf(requirement, membersOf(requirement, packageById))
    },

    async fetchRequirementPackages(packageIds) {
      const db = sessionDb()
      const [packageById, types] = await Promise.all([packagesById(db), db.listPackageTypes()])
      const typeById = new Map(types.map((type) => [type.id, type]))
      return packageIds.flatMap((id) => {
        const pkg = packageById.get(id)
        return pkg === undefined ? [] : packageItemFromStore(pkg, pkg.packageTypeId === undefined ? undefined : typeById.get(pkg.packageTypeId))
      })
    },
  }
}
