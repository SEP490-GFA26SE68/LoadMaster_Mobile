/** Đường mở một chuyến ở màn điểm giao (hoặc tổng kết khi chuyến đã giao). */
export function tripPath(tripId: string) {
  return { pathname: '/trip/[tripId]', params: { tripId } } as const
}

/** Đường mở màn hình chi tiết chuyến của tài xế. */
export function driverTripDetailPath(tripId: string) {
  return { pathname: '/driver-trip/[tripId]', params: { tripId } } as const
}
