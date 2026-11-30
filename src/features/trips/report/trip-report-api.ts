/**
 * Hàm → endpoint backend.
 *   fetchTripReport   GET /api/trips/{id}/report
 */
import { createAdapter } from '@/data/adapter'
import { notSupported } from '@/lib/office-backend'

import { httpTripReportApi } from './trip-report-http'
import type { TripReport } from './trip-report-model'

/** Hợp đồng của màn Báo cáo chuyến. Đi theo nguồn của chuyến: kho mẫu của app không có báo cáo chuyến nên `available` là `false`. */
export type TripReportApi = {
  readonly available: boolean
  /** Chỉ chuyến đã giao hoặc bị huỷ lúc đang vận chuyển; chuyến khác là `TRIP_REPORT_NOT_AVAILABLE`. */
  fetchTripReport(tripId: string): Promise<TripReport>
}

const adapter = createAdapter<TripReportApi>('trips', {
  mock: () => ({ available: false, fetchTripReport: notSupported }),
  http: () => httpTripReportApi(),
})

/** Nguồn đang dùng có báo cáo chuyến không. */
export function tripReportAvailable(): boolean {
  return adapter().available
}

// GET /api/trips/{id}/report
export function fetchTripReport(tripId: string): Promise<TripReport> {
  return adapter().fetchTripReport(tripId)
}
