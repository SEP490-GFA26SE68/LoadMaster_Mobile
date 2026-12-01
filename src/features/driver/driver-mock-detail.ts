import { getMockDb } from '@/data/mock-db'
import { MockDbError, tripStatus } from '@/lib/mock-db'

import type { DriverTripDetail } from './driver-model'
import { isVisibleTo } from './my-trips'
import { signedIn } from './driver-mock-trips'

export async function fetchTripDetail(tripId: string): Promise<DriverTripDetail> {
  const database = getMockDb()
  const viewer = signedIn(database)
  const trip = await database.getTrip(tripId)
  if (!isVisibleTo(trip, viewer)) throw new MockDbError('NOT_FOUND', { collection: 'trips', id: tripId })
  const vehicles = await database.listVehicles()
  const vehicle = vehicles.find((v) => v.id === trip.vehicleId)
  const users = await database.listUsers()
  const dispatcher = users.find((u) => u.role === 'dispatcher')
  const status = tripStatus(trip)
  return {
    id: trip.id,
    code: trip.id,
    name: trip.name,
    status,
    departureTime: trip.departureAt,
    completedAt: trip.delivery?.completedAt,
    loadingCompleted: trip.loading?.completedAt !== undefined,
    depot: {
      name: trip.depot?.name ?? '',
      address: trip.depot?.address ?? '',
      lat: trip.depot?.lat,
      lng: trip.depot?.lng,
    },
    vehicle: vehicle
      ? {
        id: vehicle.id,
        name: vehicle.name,
        licensePlate: vehicle.name,
        maxPayloadKg: vehicle.maxPayloadKg,
        typeName: vehicle.name,
        innerLengthCm: 310,
        innerWidthCm: 160,
        innerHeightCm: 170,
        maxVolumeM3: 8.43,
      }
      : undefined,
    totalStops: trip.stops.length,
    totalPackages: trip.packages.length,
    totalWeightKg: undefined,
    dispatcher: dispatcher
      ? {
        name: dispatcher.fullName,
        phone: dispatcher.phone,
      }
      : undefined,
    totalDistanceMeters: 45200,
    totalDurationSeconds: 4800,
    stops: trip.stops.map((stop, idx) => ({
      id: stop.id,
      number: idx + 1,
      name: stop.name,
      address: stop.address,
      lat: stop.lat,
      lng: stop.lng,
      status: trip.delivery?.completedAt !== undefined ? 'COMPLETED' : 'PENDING',
      kind: 'DELIVERY',
      plannedArrival: undefined,
      actualArrival: undefined,
      deadline: stop.deadline,
      contactName: stop.contactName,
      contactPhone: stop.phone,
      packages: trip.packages
        .filter((p) => p.deliveryStop === idx + 1)
        .map((pkg) => ({
          id: pkg.id,
          code: pkg.id,
          barcode: pkg.id,
          name: pkg.name,
          weightKg: pkg.weightKg,
          lengthCm: pkg.lengthCm,
          widthCm: pkg.widthCm,
          heightCm: pkg.heightCm,
          status: trip.loading?.completedAt !== undefined ? 'LOADED' : 'PENDING',
          handlingClass: pkg.handlingClass ?? 'STANDARD',
          fragile: pkg.handlingClass === 'FRAGILE',
        })),
    })),
  }
}
