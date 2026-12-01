import { useQuery } from '@tanstack/react-query'

import { useInfiniteList } from '@/lib/useInfiniteList'

import { fetchVehicle, fetchVehicles, fetchVehicleTypes, fleetCapabilities } from './fleet-api'
import type { FleetCapabilities, FleetFilters } from './fleet-model'

/** Trạng thái xe đổi theo chuyến ở máy khác: đọc lại mỗi lần mở. */
const KEY = 'fleet'

const NO_CAPABILITIES: FleetCapabilities = { tripLinks: false }

/** Việc màn làm được với nguồn đang dùng; nguồn chưa nối (`HTTP_NOT_WIRED`) là không làm được gì. */
export function useFleetCapabilities(): FleetCapabilities {
  try {
    return fleetCapabilities()
  } catch {
    return NO_CAPABILITIES
  }
}

export function useVehicles(filters: FleetFilters) {
  return useInfiniteList([KEY, 'list', filters], (page) => fetchVehicles(filters, page))
}

export function useVehicleTypes() {
  return useQuery({ queryKey: [KEY, 'types'], queryFn: fetchVehicleTypes })
}

export function useVehicle(vehicleId: string) {
  return useQuery({ queryKey: [KEY, 'detail', vehicleId], queryFn: () => fetchVehicle(vehicleId), staleTime: 0 })
}
