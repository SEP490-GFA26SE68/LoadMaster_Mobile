import { OfflineGate } from '@/components/OfflineGate'
import { PackageListScreen } from '@/features/packages/PackageListScreen'

/** Tab Kho kiện của nhân viên kho; mất mạng khi đọc ghi máy chủ thì có dải "Mất kết nối" và nút ghi mờ. */
export default function PackagesRoute() {
  return (
    <OfflineGate feature="packages">
      <PackageListScreen tab />
    </OfflineGate>
  )
}
