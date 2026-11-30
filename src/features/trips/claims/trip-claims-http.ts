import { api, type ApiClient } from '@/data/http'
import { isoFromBackend, optionalIso } from '@/lib/office-backend'

import type { TripClaimsApi } from './trip-claims-api'
import type { PendingTripClaimDto } from './trip-claims-http-dto'
import type { PendingTripClaim } from './trip-claims-model'

/** Nguồn backend của phiếu xin chuyến. Máy chủ tự lọc theo công ty và tự kiểm quyền xem (điều phối viên, quản lý công ty). */
export function httpTripClaimsApi({ client = api }: { readonly client?: () => ApiClient } = {}): TripClaimsApi {
  return {
    available: true,

    // GET /api/trip-claims?status=PENDING
    async fetchPendingClaims() {
      const claims = await client().get<PendingTripClaimDto[] | null>('/api/trip-claims', { query: { status: 'PENDING' } })
      return (claims ?? []).map(pendingClaimOf)
    },
  }
}

function pendingClaimOf(dto: PendingTripClaimDto): PendingTripClaim {
  return {
    id: String(dto.claimId),
    tripId: textOf(dto.tripCode) ?? String(dto.tripId),
    tripName: textOf(dto.tripName),
    departureAt: optionalIso(dto.departureTime) ?? null,
    origin: textOf(dto.originWarehouse),
    stopCount: dto.stopCount,
    driverName: dto.driverName,
    driverPhone: textOf(dto.driverPhone),
    note: textOf(dto.note),
    sentAt: isoFromBackend(dto.createdAt),
  }
}

/** Chữ trống của máy chủ là không có. */
function textOf(value: string | null): string | null {
  const text = value?.trim()
  return text === undefined || text === '' ? null : text
}
