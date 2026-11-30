/**
 * Hàm → endpoint backend; mỗi nguồn là một adapter (`fleet-mock.ts` kho mẫu, `fleet-http.ts` backend). Chỉ đọc.
 *   fetchVehicles       GET   /api/vehicles (tải trọng ghép từ GET /api/vehicle-types)
 *   fetchVehicleTypes   GET   /api/vehicle-types
 *   fetchVehicle        GET   /api/vehicles/{id} + GET /api/vehicles/{id}/config
 */
import { createAdapter } from '@/data/adapter'
import { dataConfig } from '@/data/config'
import type { ListPage } from '@/lib/paged'

import { httpFleetApi } from './fleet-http'
import { mockFleetApi } from './fleet-mock'
import type { FleetCapabilities, FleetFilters, VehicleDetail, VehicleItem, VehicleTypeOption } from './fleet-model'

/** Hợp đồng dữ liệu của màn Đội xe: xe của công ty người đang đăng nhập, theo tên. */
export type FleetApi = {
  readonly capabilities: FleetCapabilities
  fetchVehicles(filters: FleetFilters, page: number): Promise<ListPage<VehicleItem>>
  /** Loại xe của công ty, để lọc. */
  fetchVehicleTypes(): Promise<readonly VehicleTypeOption[]>
  fetchVehicle(vehicleId: string): Promise<VehicleDetail>
}

const tripsSource = dataConfig.sources.trips

const adapter = createAdapter<FleetApi>('fleet', {
  mock: () => mockFleetApi({ tripLinks: tripsSource === 'mock' }),
  http: () => httpFleetApi({ tripLinks: tripsSource === 'http' }),
})

/** Việc màn Đội xe làm được với nguồn đang dùng. */
export function fleetCapabilities(): FleetCapabilities {
  return adapter().capabilities
}

// GET /api/vehicles
export function fetchVehicles(filters: FleetFilters, page: number): Promise<ListPage<VehicleItem>> {
  return adapter().fetchVehicles(filters, page)
}

// GET /api/vehicle-types
export function fetchVehicleTypes(): Promise<readonly VehicleTypeOption[]> {
  return adapter().fetchVehicleTypes()
}

// GET /api/vehicles/{id}
export function fetchVehicle(vehicleId: string): Promise<VehicleDetail> {
  return adapter().fetchVehicle(vehicleId)
}
