import { useRouter } from 'expo-router'
import { useEffect } from 'react'

import { WAREHOUSE_LIST } from './session-routes'

/**
 * Về tab Kho bằng `dismissTo` (như `useLeaveSession`), không bằng `<Redirect>`: màn kho mở chồng lên thanh tab, `Redirect` thay nó bằng
 * một thanh tab thứ hai — lùi trên Android là về một tab Kho nữa. Dùng ở route kho mẫu không có (Xe ở kho, phương án 3D).
 */
export function LeaveToWarehouseList() {
  const router = useRouter()
  useEffect(() => {
    router.dismissTo(WAREHOUSE_LIST)
  }, [router])
  return null
}
