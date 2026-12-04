import { api, type ApiClient } from '@/data/http'

import type { TripReportApi } from './trip-report-api'
import type { TripReportDto } from './trip-report-http-dto'
import { tripReportOf } from './trip-report-http-mapping'

/** Nguồn backend của báo cáo chuyến. Máy chủ nhận mã chuyến lẫn mã số, tự kiểm quyền xem và chuyến đã có báo cáo chưa. */
export function httpTripReportApi({ client = api }: { readonly client?: () => ApiClient } = {}): TripReportApi {
  return {
    available: true,

    // GET /api/trips/{id}/report
    async fetchTripReport(tripId) {
      return tripReportOf(await client().get<TripReportDto>(`/api/trips/${encodeURIComponent(tripId)}/report`))
    },
  }
}
