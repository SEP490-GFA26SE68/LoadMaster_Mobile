/*
 * DTO của màn Phương án 3D: `TripLoadPlansResponse` (các trường màn đọc) và `TripVehicleConfigResponse`. Chỉ adapter `http` import file này.
 * Toạ độ, kích thước là cm, khối lượng kg.
 */

/** `BigDecimal`: số, hoặc chuỗi khi máy chủ ghi bằng chuỗi. */
type Decimal = number | string

export type PlanPlacementDto = {
  readonly id: number
  readonly packageId: number
  readonly packageCode?: string | null
  readonly trackingBarcode?: string | null
  readonly weightKg?: Decimal | null
  readonly posX: Decimal | null
  readonly posY: Decimal | null
  readonly posZ: Decimal | null
  readonly packedLength: Decimal | null
  readonly packedWidth: Decimal | null
  readonly packedHeight: Decimal | null
  readonly rotationType?: number | null
  readonly stepSequence?: number | null
  readonly stopId?: number | null
  readonly stopName?: string | null
  readonly stopSequence?: number | null
}

export type LoadPlanDto = {
  readonly id: number
  /** Xe của lần chạy tối ưu; phương án cũ không ghi. */
  readonly vehicleId?: number | null
  readonly stale?: boolean | null
  readonly placements?: readonly PlanPlacementDto[] | null
}

/** `GET /api/trips/{id}/load-plans`: mọi phương án, cũ trước mới sau; `approvedPlanId` là bản duyệt mới nhất. */
export type TripLoadPlansDto = {
  readonly approvedPlanId?: number | null
  readonly plans?: readonly LoadPlanDto[] | null
}

/** `GET /api/vehicles/{id}/config`. Vật cản đi thẳng vào khung 3D nên giữ nguyên dạng máy chủ trả. */
export type VehicleConfigDto = {
  readonly vehicleId: number
  readonly vehicleName?: string | null
  readonly licensePlate?: string | null
  readonly innerLength?: Decimal | null
  readonly innerWidth?: Decimal | null
  readonly innerHeight?: Decimal | null
  readonly doorWidth?: Decimal | null
  readonly doorHeight?: Decimal | null
  readonly maxPayloadKg?: Decimal | null
  readonly obstacles?: readonly Readonly<Record<string, unknown>>[] | null
  readonly bodyStyle?: string | null
}
