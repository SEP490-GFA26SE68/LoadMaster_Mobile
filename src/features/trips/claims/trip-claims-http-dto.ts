/** Một dòng của `GET /api/trip-claims?status=PENDING` (`PendingTripClaimResponse` của backend), phiếu gửi trước đứng trước. */
export type PendingTripClaimDto = {
  readonly claimId: number
  readonly tripId: number
  readonly tripCode: string | null
  readonly tripName: string | null
  readonly departureTime: string | null
  readonly originWarehouse: string | null
  readonly stopCount: number
  readonly driverUserId: number
  readonly driverName: string
  readonly driverPhone: string | null
  readonly note: string | null
  readonly createdAt: string
}
