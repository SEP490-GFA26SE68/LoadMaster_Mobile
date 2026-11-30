import { useRouter } from 'expo-router'
import { useEffect } from 'react'

import { TRIP_LIST } from './trip-routes'

/**
 * Về tab Chuyến hàng bằng `dismissTo`, không bằng `<Redirect>`: màn chuyến mở chồng lên thanh tab, `Redirect` thay nó bằng một thanh tab
 * thứ hai. Dùng ở route mà nguồn dữ liệu đang chạy không có (phiếu xin chuyến, báo cáo chuyến, phương án 3D của kho mẫu).
 */
export function LeaveToTripList() {
  const router = useRouter()
  useEffect(() => {
    router.dismissTo(TRIP_LIST)
  }, [router])
  return null
}
