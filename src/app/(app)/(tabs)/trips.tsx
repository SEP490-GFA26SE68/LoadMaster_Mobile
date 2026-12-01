import { MyTripsScreen } from '@/features/driver/MyTripsScreen'
import { DriverOfflineGate } from '@/features/driver/offline/DriverOfflineGate'

/** Tab Chuyến của tôi (tài xế); mất mạng khi đọc ghi máy chủ thì có dải "Mất kết nối", nút ghi mờ và dải việc chờ gửi. */
export default function MyTripsRoute() {
  return (
    <DriverOfflineGate>
      <MyTripsScreen />
    </DriverOfflineGate>
  )
}
