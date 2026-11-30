import { api, type ApiClient } from '@/data/http'
import { compareText } from '@/lib/list-filter'
import { readAllPages, withStatusCode } from '@/lib/office-backend'
import { readListPage } from '@/lib/paged'

import type { FleetApi } from './fleet-api'
import {
  BACKEND_STATUS,
  payloadOf,
  vehicleDetailOf,
  vehicleItemOf,
  vehicleTypeOf,
  type VehicleConfigDto,
  type VehicleDto,
  type VehicleTypeDto,
} from './fleet-http-dto'
import type { VehicleItem } from './fleet-model'

/*
 * Nguồn máy chủ của màn Đội xe (quyền `VEHICLES_READ`, `VEHICLE_TYPES_READ`): máy chủ tìm theo tên, biển số, mã rồi lọc, sắp và cắt trang.
 * Tải trọng chỉ có ở loại xe nên mỗi lượt đọc danh sách đọc kèm danh mục loại xe.
 */

const path = (vehicleId: string) => `/api/vehicles/${encodeURIComponent(vehicleId)}`

export function httpFleetApi({ tripLinks, client = api }: { readonly tripLinks: boolean; readonly client?: () => ApiClient }): FleetApi {
  const readTypes = () => readAllPages<VehicleTypeDto>(client(), '/api/vehicle-types')

  return {
    capabilities: { tripLinks },

    async fetchVehicles({ search, status, typeId }, page) {
      const payloadByType = readTypes().then((types) => new Map(types.map((type) => [type.id, payloadOf(type)])))
      const query = {
        search: search.trim() || undefined,
        status: status === null ? undefined : BACKEND_STATUS[status],
        vehicleTypeId: typeId ?? undefined,
        sortBy: 'name',
        sortDir: 'ASC',
      }
      const [rows, payloads] = await Promise.all([
        readListPage<VehicleDto, VehicleDto>(client(), '/api/vehicles', query, page, (dto) => dto),
        payloadByType,
      ])
      const items: readonly VehicleItem[] = rows.items.map((dto) =>
        vehicleItemOf(dto, dto.vehicleTypeId === null ? null : (payloads.get(dto.vehicleTypeId) ?? null)))
      return { items, nextPage: rows.nextPage }
    },

    async fetchVehicleTypes() {
      return (await readTypes()).map(vehicleTypeOf).toSorted((a, b) => compareText(a.name, b.name))
    },

    async fetchVehicle(vehicleId) {
      const [vehicle, config] = await withStatusCode(
        Promise.all([client().get<VehicleDto>(path(vehicleId)), client().get<VehicleConfigDto>(`${path(vehicleId)}/config`)]),
        { 404: 'NOT_FOUND' },
      )
      return vehicleDetailOf(vehicle, config)
    },
  }
}
