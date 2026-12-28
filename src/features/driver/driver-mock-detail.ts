import { getMockDb } from '@/data/mock-db'
import { MockDbError, tripStatus } from '@/lib/mock-db'
import { vehicleParts } from '@/components/VehicleLine'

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
  // Tên xe của kho mẫu là "Tên · biển số": biển số là phần sau dấu " · ", lòng thùng lấy từ chính cấu hình xe
  const parts = vehicle ? vehicleParts(vehicle.name) : undefined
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
        name: parts?.model,
        licensePlate: parts?.plate ?? vehicle.name,
        maxPayloadKg: vehicle.maxPayloadKg,
        typeName: parts?.model,
        innerLengthCm: vehicle.innerLengthCm,
        innerWidthCm: vehicle.innerWidthCm,
        innerHeightCm: vehicle.innerHeightCm,
        maxVolumeM3: Math.round((vehicle.innerLengthCm * vehicle.innerWidthCm * vehicle.innerHeightCm) / 10_000) / 100,
      }
      : undefined,
    totalStops: trip.stops.length,
    totalPackages: trip.packages.reduce((sum, line) => sum + line.quantity, 0),
    totalWeightKg: undefined,
    dispatcher: dispatcher
      ? {
        name: dispatcher.fullName,
        phone: dispatcher.phone,
      }
      : undefined,
    // Chuyến không có tuyến thì không có số để nói: vắng, màn bỏ hai ô đó
    totalDistanceMeters: trip.routePlan === undefined ? undefined : Math.round(trip.routePlan.totalKm * 1000),
    totalDurationSeconds: trip.routePlan === undefined ? undefined : Math.round(trip.routePlan.totalMinutes * 60),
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
