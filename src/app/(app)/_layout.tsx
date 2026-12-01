import { Stack } from 'expo-router'

import { AppLockGate } from '@/features/app-lock/AppLockGate'
import { accountLockOf } from '@/features/auth/account-lock'
import { AccountLockedScreen } from '@/features/auth/AccountLockedScreen'
import { useAuth, useCan } from '@/features/auth/AuthProvider'
import { hasScreen } from '@/features/auth/landing'
import { useCompanyWarehousesCapabilities } from '@/features/company-warehouses/useCompanyWarehousesQueries'
import { useShippingCustomersCapabilities } from '@/features/warehouse/customers/useShippingCustomersQueries'
import { useTheme } from '@/theme/theme'

/** Mở thẳng một màn chồng (thông báo đẩy, liên kết sâu) vẫn có thanh tab bên dưới để quay về. */
export const unstable_settings = { initialRouteName: '(tabs)' }

/**
 * Màn nào trong nhóm (kể cả thanh tab) ném lỗi lúc vẽ thì cả nhóm nhường chỗ cho màn lỗi chung, nên route mới trong nhóm không tự bắt
 * lỗi. "Thử lại" dựng lại cả nhóm từ đầu.
 */
export { RouteErrorScreen as ErrorBoundary } from '@/features/errors/RouteErrorScreen'

/**
 * Nhóm đã đăng nhập: thanh tab đáy (`(tabs)`) và các màn mở chồng lên nó, có lối quay lại — thông tin cá nhân và cài đặt (mọi vai trò), một
 * chuyến của tài xế, phiên soạn → xếp một chuyến và khách gửi hàng của nhân viên kho, chi tiết, báo cáo, phương án 3D, phiếu xin chuyến và giám sát một chuyến
 * đang chạy của điều phối viên và quản lý công ty, mức lương và phiếu lương một nhân viên kho (quản lý công ty), yêu cầu giao, đội xe, kho bãi
 * (chỉ quản lý công ty), kho kiện (quản lý công ty xem; nhân viên kho thêm, sửa), thông báo (của cả bốn vai trò), trợ lý AI Lumo (tài xế, nhân viên kho, quản lý công ty), yêu cầu hỗ trợ
 * (mọi vai trò gửi được yêu cầu). Màn làm việc nằm sau quyền của nó (`Stack.Protected`): vai trò thiếu quyền không mở được route. Màn chồng
 * mới thêm một `Stack.Screen` ở đây.
 * Tài khoản bị khoá ở máy chủ (gói cước hết hạn, bị gắn cờ — `account-lock.ts`) thì cả nhóm nhường chỗ cho màn khoá: mọi màn khác chỉ
 * nhận 403. Còn lại thì cả nhóm nằm sau khoá ứng dụng (`AppLockGate`, người dùng tự bật ở Cài đặt).
 */
export default function AppLayout() {
  const { colors } = useTheme()
  const can = useCan()
  const { status, user } = useAuth()
  const { warehouses } = useCompanyWarehousesCapabilities()
  const { customers } = useShippingCustomersCapabilities()
  const lock = accountLockOf(user)
  // Đang mở lại phiên (dưới splash): chưa biết quyền nên chưa dựng màn nào; trạng thái của liên kết sâu vẫn nằm ở router, mở được khi xong
  if (status === 'restoring') return null
  if (lock !== null) return <AccountLockedScreen reason={lock} />
  return (
    <AppLockGate>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.app } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="settings" />
        <Stack.Protected guard={can('driver.operate')}>
          <Stack.Screen name="trip/[tripId]" />
          <Stack.Screen name="driver-trip/[tripId]" />
          <Stack.Screen name="driver-payroll" />
          <Stack.Screen name="driver-history" />
        </Stack.Protected>
        <Stack.Protected guard={can('warehouse.operate')}>
          <Stack.Screen name="loading/[tripId]" />
          <Stack.Screen name="vehicle-presence" />
          <Stack.Screen name="plan-3d/[tripId]" />
        </Stack.Protected>
        <Stack.Protected guard={customers && can('warehouse.operate')}>
          <Stack.Screen name="warehouse-customers" />
        </Stack.Protected>
        <Stack.Protected guard={can('trips.view')}>
          <Stack.Screen name="trip-detail/[tripId]" />
          <Stack.Screen name="trip-claims" />
          <Stack.Screen name="trip-report/[tripId]" />
          <Stack.Screen name="trip-plan/[tripId]" />
        </Stack.Protected>
        <Stack.Protected guard={can('monitoring.view')}>
          <Stack.Screen name="live/[tripId]" />
          <Stack.Screen name="monitoring/[tripId]" />
        </Stack.Protected>
        <Stack.Protected guard={can('payroll.manage')}>
          <Stack.Screen name="company-payroll-rates" />
          <Stack.Screen name="company-payroll-driver/[driverId]" />
          <Stack.Screen name="company-payroll-dispatcher/[dispatcherId]" />
          <Stack.Screen name="company-payroll-worker/[workerId]" />
        </Stack.Protected>
        {/* `hasScreen` xét cả vai trò, vì vai trò khác có quyền xem nhưng màn của họ ở bản web */}
        <Stack.Protected guard={hasScreen(user?.role, 'company-requirements')}>
          <Stack.Screen name="company-requirements/index" />
          <Stack.Screen name="company-requirements/[requirementId]" />
        </Stack.Protected>
        <Stack.Protected guard={hasScreen(user?.role, 'fleet')}>
          <Stack.Screen name="fleet/index" />
          <Stack.Screen name="fleet/[vehicleId]" />
        </Stack.Protected>
        <Stack.Protected guard={warehouses && hasScreen(user?.role, 'company-warehouses')}>
          <Stack.Screen name="company-warehouses" />
        </Stack.Protected>
        <Stack.Protected guard={hasScreen(user?.role, 'company-packages')}>
          <Stack.Screen name="company-packages/index" />
          <Stack.Screen name="company-packages/[packageId]" />
        </Stack.Protected>
        {/* Quản lý công ty chỉ xem kho kiện */}
        <Stack.Protected guard={hasScreen(user?.role, 'company-packages') && can('packages.manage')}>
          <Stack.Screen name="company-packages/new" />
          <Stack.Screen name="company-packages/edit/[packageId]" />
          <Stack.Screen name="company-packages/types/index" />
          <Stack.Screen name="company-packages/types/new" />
          <Stack.Screen name="company-packages/types/[typeId]" />
        </Stack.Protected>
        <Stack.Protected guard={can('driver.operate') || can('warehouse.operate') || can('trips.view')}>
          <Stack.Screen name="notifications" />
        </Stack.Protected>
        {/* `payroll.manage` là quyền riêng của quản lý công ty: điều phối viên chưa có trợ lý trên app */}
        <Stack.Protected guard={can('driver.operate') || can('warehouse.operate') || can('payroll.manage')}>
          <Stack.Screen name="assistant" />
        </Stack.Protected>
        <Stack.Protected guard={can('support.create')}>
          <Stack.Screen name="support/index" />
          <Stack.Screen name="support/new" />
          <Stack.Screen name="support/[ticketId]" />
        </Stack.Protected>
      </Stack>
    </AppLockGate>
  )
}
