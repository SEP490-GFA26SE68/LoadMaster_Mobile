import type { OpenTripDto, TripClaimDto } from './driver-http-dto'
import { vnInstant } from './driver-http-mapping'
import type { DriverTripClaim, OpenTrip, OpenTripStatus, TripClaimStatus } from './driver-model'

export function openTripOf(dto: OpenTripDto): OpenTrip {
  const tripId = String(dto.tripId ?? dto.id)
  return {
    id: tripId,
    tripId,
    tripCode: dto.tripCode ?? tripId,
    tripName: dto.tripName ?? '',
    departureTime: vnInstant(dto.departureTime) ?? null,
    originWarehouse: dto.originWarehouse ?? '',
    stopCount: dto.stopCount ?? 0,
    myClaimStatus: (dto.myClaimStatus as TripClaimStatus) ?? null,
    myRejectReason: dto.myRejectReason ?? null,
    status: (dto.status as OpenTripStatus | undefined) ?? null,
  }
}

export function tripClaimOf(dto: TripClaimDto): DriverTripClaim {
  return {
    id: String(dto.id),
    tripId: String(dto.tripId),
    driverUserId: String(dto.driverUserId),
    driverName: dto.driverName ?? '',
    driverPhone: dto.driverPhone ?? '',
    status: dto.status as TripClaimStatus,
    note: dto.note ?? null,
    createdAt: vnInstant(dto.createdAt.replace(' ', 'T')) ?? dto.createdAt,
    decidedById: dto.decidedById !== null && dto.decidedById !== undefined ? String(dto.decidedById) : null,
    decidedByName: dto.decidedByName ?? null,
    decidedAt: dto.decidedAt ? vnInstant(dto.decidedAt.replace(' ', 'T')) ?? dto.decidedAt : null,
    rejectReason: dto.rejectReason ?? null,
  }
}
