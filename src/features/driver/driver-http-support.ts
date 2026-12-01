import { isApiError, type ApiClient, type ApiError } from '@/data/http'

import type { DriverCapabilities, DriverSupport } from './driver-model'

/** Máy chủ không báo nhịp đọc lại: màn chuyến còn việc (đang soạn, xếp, giao) đọc lại mỗi 30 giây để thấy tiến độ ghi từ nơi khác. */
export const SERVER_REFRESH_MS = 30_000

/**
 * Việc tài xế làm được khi nguồn là máy chủ: xuất phát ở thẻ chuyến (máy chủ không mở màn điểm giao trước khi xe chạy), "Đã đến", dỡ và
 * xác nhận tay ở điểm giao, sự cố theo kiện và sự cố trên đường, vị trí điện thoại, chuông.
 */
export const HTTP_DRIVER_CAPABILITIES: DriverCapabilities = {
  payroll: true,
  depart: false,
  departFromList: true,
  arrive: true,
  manualConfirm: true,
  deliveryIssues: true,
  tripExceptions: true,
  gps: true,
  notifications: true,
  gpsLocalOnly: false,
  tripClaims: true,
}

/**
 * Backend từ chối với mã HTTP `status`: phản hồi không kèm mã nghiệp vụ (client đặt mã chung `SERVER_ERROR`), hoặc kèm đúng mã `code`
 * của `ErrorCode` gây ra nó.
 */
export const refused = (error: unknown, status: number, code?: string): error is ApiError =>
  isApiError(error) && error.status === status && (error.code === 'SERVER_ERROR' || error.code === code)

/** Việc máy chủ đã bật; máy chủ cũ chưa có endpoint (404 không kèm mã) thì chưa bật việc nào. Lỗi khác ném nguyên. */
export async function supportOf(client: ApiClient): Promise<DriverSupport> {
  try {
    const dto = await client.get<Partial<Record<keyof DriverSupport, unknown>>>('/api/driver/capabilities')
    return { deliveryProof: dto.deliveryProof === true, offlineReplay: dto.offlineReplay === true }
  } catch (error) {
    if (refused(error, 404)) return { deliveryProof: false, offlineReplay: false }
    throw error
  }
}

/** Backend báo mã nghiệp vụ `code` (`AppException`). */
export const coded = (error: unknown, code: string): error is ApiError => isApiError(error) && error.code === code
