import { getMockDb } from '@/data/mock-db'
import { axleLoadsOf } from '@/domain/metrics'
import type { VehicleConfig } from '@/domain/models'
import { compareText, matchesQuery } from '@/lib/list-filter'
import { MockDbError, type MockDb, type VehicleState, type VehicleType } from '@/lib/mock-db'
import { slicePage } from '@/lib/paged'

import type { FleetApi } from './fleet-api'
import { countObstacles, type VehicleFacts, type VehicleItem } from './fleet-model'

/*
 * Nguồn kho mẫu của màn Đội xe: kho biết người đang đăng nhập và chỉ trả xe của công ty người đó. Không có phiên thì kho không lọc gì, nên
 * mọi lệnh đòi phiên trước (`NOT_SIGNED_IN`).
 */

function sessionDb(): MockDb {
  const db = getMockDb()
  if (!db.sessionUser()) throw new MockDbError('NOT_SIGNED_IN', {})
  return db
}

type Lookups = { readonly stateById: ReadonlyMap<string, VehicleState>; readonly typeByVehicle: ReadonlyMap<string, VehicleType> }

async function lookups(db: MockDb): Promise<Lookups> {
  const [states, types, assignments] = await Promise.all([db.listVehicleStates(), db.listVehicleTypes(), db.listVehicleTypeAssignments()])
  const typeById = new Map(types.map((type) => [type.id, type]))
  return {
    stateById: new Map(states.map((state) => [state.vehicleId, state])),
    typeByVehicle: new Map(
      assignments.flatMap(({ vehicleId, vehicleTypeId }) => {
        const type = typeById.get(vehicleTypeId)
        return type === undefined ? [] : [[vehicleId, type] as const]
      }),
    ),
  }
}

function itemOf(vehicle: VehicleConfig, { stateById, typeByVehicle }: Lookups): VehicleItem {
  const state = stateById.get(vehicle.id)
  const status = state?.status ?? 'available'
  return {
    id: vehicle.id,
    name: vehicle.name,
    status,
    typeName: typeByVehicle.get(vehicle.id)?.name ?? null,
    payloadKg: vehicle.maxPayloadKg > 0 ? vehicle.maxPayloadKg : null,
    tripId: status === 'in_use' ? (state?.tripId ?? null) : null,
    maintenance: status === 'maintenance' ? (state?.maintenance ?? null) : null,
  }
}

function factsOf(vehicle: VehicleConfig, type: VehicleType | undefined): VehicleFacts {
  const axles = axleLoadsOf(vehicle, { totalKg: 0 })
  return {
    lengthCm: vehicle.innerLengthCm,
    widthCm: vehicle.innerWidthCm,
    heightCm: vehicle.innerHeightCm,
    door: { widthCm: vehicle.doorWidthCm, heightCm: vehicle.doorHeightCm },
    clearanceCm: vehicle.clearanceCm > 0 ? vehicle.clearanceCm : null,
    axleCount: vehicle.axles?.length || null,
    frontLimitKg: axles.status === 'computed' ? (axles.front.limitKg ?? null) : null,
    rearLimitKg: axles.status === 'computed' ? (axles.rear.limitKg ?? null) : null,
    obstacles: countObstacles(vehicle.obstacles.map((obstacle) => obstacle.type)),
    bodyStyle: type?.bodyStyle ?? null,
  }
}

export function mockFleetApi({ tripLinks }: { readonly tripLinks: boolean }): FleetApi {
  return {
    capabilities: { tripLinks },

    async fetchVehicles({ search, status, typeId }, page) {
      const db = sessionDb()
      const [vehicles, found] = await Promise.all([db.listVehicles(), lookups(db)])
      const rows = vehicles
        .filter((vehicle) => typeId === null || found.typeByVehicle.get(vehicle.id)?.id === typeId)
        .map((vehicle) => itemOf(vehicle, found))
        .filter((item) => (status === null || item.status === status) && matchesQuery([item.name, item.id, item.typeName], search))
        .toSorted((a, b) => compareText(a.name, b.name))
      return slicePage(rows, page)
    },

    async fetchVehicleTypes() {
      const types = await sessionDb().listVehicleTypes()
      return types.map(({ id, name }) => ({ id, name })).toSorted((a, b) => compareText(a.name, b.name))
    },

    async fetchVehicle(vehicleId) {
      const db = sessionDb()
      const [vehicle, found] = await Promise.all([db.getVehicle(vehicleId), lookups(db)])
      return { ...itemOf(vehicle, found), facts: factsOf(vehicle, found.typeByVehicle.get(vehicleId)) }
    },
  }
}
