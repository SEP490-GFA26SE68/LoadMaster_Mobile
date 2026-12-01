import { getMockDb } from '@/data/mock-db'
import { MockDbError, type MockDb, type Trip, type TripMonitoring } from '@/lib/mock-db'
import type { User } from '@/types/user'

import type { DriverTripRow, DriverTrips } from './driver-model'
import { driverPlan, isVisibleTo, myTrips, MY_TRIP_GROUPS, type MyTripGroup, type MyTripRow } from './my-trips'
import { stopListTimings } from './stop-timing'
import { tripScreen } from './trip-screen'

export function signedIn(db: MockDb): User {
  const viewer = db.sessionUser()
  if (!viewer) throw new MockDbError('NOT_SIGNED_IN', {})
  return viewer
}

/** Chuyến đang chạy và đã có tuyến: kho tính được vị trí xe và giờ đến từ đó. */
const isLive = (row: Pick<MyTripRow, 'status' | 'schedule'>) => row.status === 'IN_TRANSIT' && row.schedule.routePlan !== undefined

function tripRow(row: MyTripRow, live: TripMonitoring | undefined, sourceTrip?: Trip): DriverTripRow {
  const { byStop, sources } = stopListTimings(row.schedule, row.status === 'IN_TRANSIT' ? live : undefined)
  const routePlan = row.schedule.routePlan
  const totalWeightKg =
    sourceTrip !== undefined
      ? Math.round(sourceTrip.packages.reduce((sum, pkg) => sum + pkg.weightKg * pkg.quantity, 0) * 100) / 100
      : undefined
  const totalDistanceMeters = routePlan !== undefined ? Math.round(routePlan.totalKm * 1000) : undefined
  const estimatedDurationSeconds = routePlan !== undefined ? Math.round(routePlan.totalMinutes * 60) : undefined
  const lastRouteStop = routePlan !== undefined && routePlan.stops.length > 0 ? routePlan.stops[routePlan.stops.length - 1] : undefined
  const estimatedCompletionTime = lastRouteStop?.eta
  return {
    id: row.id,
    code: row.code ?? row.id,
    name: row.name,
    date: row.scheduledDate,
    vehicleName: row.vehicleName,
    status: row.status,
    sub: row.sub,
    manualSub: row.manualSub,
    stopCount: row.stopCount,
    packageCount: row.packageCount,
    ...(totalWeightKg === undefined ? {} : { totalWeightKg }),
    ...(totalDistanceMeters === undefined ? {} : { totalDistanceMeters }),
    ...(estimatedDurationSeconds === undefined ? {} : { estimatedDurationSeconds }),
    ...(estimatedCompletionTime === undefined ? {} : { estimatedCompletionTime }),
    currentStop: row.currentStop,
    completedAt: row.completedAt,
    issueCount: row.issueCount,
    recheck: row.recheck,
    stops: row.stops.map((stop) => ({ ...stop, timing: byStop.get(stop.number) })),
    etaSources: row.stops.length > 0 ? sources : [],
  }
}

export async function fetchMyTrips(): Promise<DriverTrips> {
  const db = getMockDb()
  const viewer = signedIn(db)
  const [trips, vehicles] = await Promise.all([db.listTrips(), db.listVehicles()])
  const tripById = new Map(trips.map((trip) => [trip.id, trip]))
  // Chuyến còn lập kế hoạch và chuyến đã huỷ không hiện ở "Chuyến của tôi": không cần đọc revision của chúng
  const visible = trips.filter((trip) => isVisibleTo(trip, viewer) && trip.phase !== 'planning' && trip.phase !== 'cancelled')
  const entries = await Promise.all(visible.map(async (trip) => ({ trip, revisions: await db.listRevisions(trip.id) })))
  const rows = myTrips(entries, new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.name])), viewer)
  const live = new Map(
    await Promise.all(rows.inTransit.filter(isLive).map(async (row) => [row.id, await db.getTripMonitoring(row.id)] as const)),
  )
  const groups = Object.fromEntries(
    MY_TRIP_GROUPS.map((group) => [group, rows[group].map((row) => tripRow(row, live.get(row.id), tripById.get(row.id)))]),
  ) as Record<MyTripGroup, DriverTripRow[]>
  const waits = [...live.values()].flatMap((entry) => (entry.refreshMs === null ? [] : [entry.refreshMs]))
  return { groups, history: groups.recent, refreshMs: waits.length === 0 ? null : Math.min(...waits) }
}

export async function fetchTripScreen(tripId: string) {
  const db = getMockDb()
  const viewer = signedIn(db)
  const [trip, revisions] = await Promise.all([db.getTrip(tripId), db.listRevisions(tripId)])
  if (!isVisibleTo(trip, viewer)) throw new MockDbError('NOT_FOUND', { collection: 'trips', id: tripId })
  const live = trip.phase === 'delivering' && trip.routePlan !== undefined ? await db.getTripMonitoring(tripId) : undefined
  return tripScreen({ trip, plan: driverPlan(trip, revisions) ?? null, live })
}
