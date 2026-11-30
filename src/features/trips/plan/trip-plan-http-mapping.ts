import { ApiError } from '@/data/http'
import { decimalOf } from '@/lib/office-backend'
import type { ServerPlacement } from '@/features/warehouse/warehouse-server-model'

import type { TripDto } from '../trips-http-dto'
import { tripCodeOf, vehicleLabel } from '../trips-http-mapping'
import type { LoadPlanDto, PlanPlacementDto, VehicleConfigDto } from './trip-plan-http-dto'
import type { TripPlan } from './trip-plan-model'

/** Số đo bắt buộc của một chỗ xếp: thiếu là dữ liệu hỏng của máy chủ, không điền 0. */
function measure(value: number | string | null): number {
  const number = decimalOf(value)
  if (number === null) throw new ApiError('SERVER_ERROR')
  return number
}

const textOf = (value: string | null | undefined) => value?.trim() || null

function placementOf(dto: PlanPlacementDto): ServerPlacement {
  const packageId = String(dto.packageId)
  const packageCode = textOf(dto.packageCode)
  const barcode = textOf(dto.trackingBarcode)
  return {
    id: String(dto.id),
    packageId,
    name: packageCode ?? barcode ?? packageId,
    barcode,
    packageCode,
    qrToken: null,
    x: measure(dto.posX),
    y: measure(dto.posY),
    z: measure(dto.posZ),
    lengthCm: measure(dto.packedLength),
    widthCm: measure(dto.packedWidth),
    heightCm: measure(dto.packedHeight),
    weightKg: decimalOf(dto.weightKg),
    sequence: dto.stepSequence ?? 0,
    stopSequence: dto.stopSequence ?? null,
    stopName: textOf(dto.stopName),
  }
}

/**
 * Phương án ở dạng `GET /api/warehouse/tasks/{id}/plan`: bản nhúng khung 3D của web chỉ đọc dạng đó, còn endpoint đó chỉ dành cho nhân viên
 * kho. Không có phiên xếp nên không kiện nào có kết quả (`status` rỗng).
 */
function sessionOf(trip: TripDto, plan: LoadPlanDto, vehicle: VehicleConfigDto, rows: readonly { dto: PlanPlacementDto; placement: ServerPlacement }[]) {
  return {
    executionId: null,
    approved: true,
    stale: false,
    loadPlanId: plan.id,
    tripId: trip.id,
    tripCode: trip.tripCode,
    vehicleInfo: vehicle.vehicleName ?? null,
    licensePlate: vehicle.licensePlate ?? null,
    innerLength: decimalOf(vehicle.innerLength),
    innerWidth: decimalOf(vehicle.innerWidth),
    innerHeight: decimalOf(vehicle.innerHeight),
    doorWidth: decimalOf(vehicle.doorWidth),
    doorHeight: decimalOf(vehicle.doorHeight),
    maxPayloadKg: decimalOf(vehicle.maxPayloadKg),
    bodyStyle: vehicle.bodyStyle ?? null,
    obstacles: vehicle.obstacles ?? [],
    totalPackages: rows.length,
    status: null,
    placements: rows.map(({ dto, placement }) => ({
      placementId: dto.id,
      packageId: dto.packageId,
      packageName: placement.name,
      packageCode: placement.packageCode,
      trackingBarcode: placement.barcode,
      qrToken: null,
      posX: placement.x,
      posY: placement.y,
      posZ: placement.z,
      packedLength: placement.lengthCm,
      packedWidth: placement.widthCm,
      packedHeight: placement.heightCm,
      rotation: dto.rotationType ?? null,
      weightKg: placement.weightKg,
      sequence: dto.stepSequence ?? null,
      stopId: dto.stopId ?? null,
      stopSequence: placement.stopSequence,
      stopName: placement.stopName,
      status: null,
    })),
  }
}

/** `vehicle` là cấu hình xe của phương án; `null` khi phương án lỗi thời (không vẽ) hoặc máy chủ không trả được xe. */
export function tripPlanOf(trip: TripDto, plan: LoadPlanDto | undefined, vehicle: VehicleConfigDto | null): TripPlan {
  const code = tripCodeOf(trip)
  if (plan === undefined) return { code, vehicle: vehicleLabel(trip), plan: null }
  const rows = (plan.placements ?? [])
    .map((dto) => ({ dto, placement: placementOf(dto) }))
    .sort((a, b) => a.placement.sequence - b.placement.sequence)
  return {
    code,
    vehicle: vehicleLabel(vehicle ?? trip),
    plan: {
      id: String(plan.id),
      stale: plan.stale === true,
      placements: rows.map((row) => row.placement),
      session: vehicle === null ? null : sessionOf(trip, plan, vehicle, rows),
    },
  }
}
