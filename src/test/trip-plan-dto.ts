import type { LoadPlanDto, VehicleConfigDto } from '@/features/trips/plan/trip-plan-http-dto'

/* DTO mẫu của màn Phương án 3D: chuyến TRIP-0041 (mã số 41), phương án 8 đã duyệt của xe 7, hai kiện cho hai điểm giao. */

export const PLAN_TRIP = {
  id: 41,
  tripCode: 'TRIP-0041',
  tripName: 'Tuyến Biên Hoà',
  vehicleId: 7,
  vehicleName: 'Hino 500',
  licensePlate: '51C-123.45',
  departureTime: '2026-10-16T07:30:00',
  status: 'PLANNED',
  stopCount: 2,
  packageCount: 2,
}

export const LOAD_PLAN: LoadPlanDto = {
  id: 8,
  vehicleId: 7,
  stale: false,
  placements: [
    {
      id: 502,
      packageId: 32,
      packageCode: 'LB-002',
      trackingBarcode: 'TB-002',
      weightKg: null,
      posX: 0,
      posY: 0,
      posZ: 0,
      packedLength: 60,
      packedWidth: 40,
      packedHeight: 50,
      rotationType: 0,
      stepSequence: 2,
      stopId: 91,
      stopName: 'Siêu thị Biên Hoà',
      stopSequence: 1,
    },
    {
      id: 501,
      packageId: 31,
      packageCode: 'LB-001',
      trackingBarcode: 'TB-001',
      weightKg: '24.50',
      posX: '100.0',
      posY: '10',
      posZ: 0,
      packedLength: '80',
      packedWidth: 60,
      packedHeight: 50,
      rotationType: 1,
      stepSequence: 1,
      stopId: 92,
      stopName: 'Kho Long Thành',
      stopSequence: 2,
    },
  ],
}

export const VEHICLE_CONFIG: VehicleConfigDto = {
  vehicleId: 7,
  vehicleName: 'Hino 500',
  licensePlate: '51C-123.45',
  innerLength: 720,
  innerWidth: 235,
  innerHeight: 240,
  doorWidth: 220,
  doorHeight: 220,
  maxPayloadKg: '8000',
  obstacles: [{ id: 3, type: 'WHEEL_ARCH', x: 400, y: 0, z: 0, length: 60, width: 30, height: 25, loadBearing: true }],
  bodyStyle: 'TRUCK_BOX',
}
