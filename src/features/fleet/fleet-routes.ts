/** Đường dẫn của Đội xe trên app (bản web là `/doi-xe`). */

export const FLEET_LIST = '/fleet'

export function vehiclePath(vehicleId: string) {
  return { pathname: '/fleet/[vehicleId]', params: { vehicleId } } as const
}
