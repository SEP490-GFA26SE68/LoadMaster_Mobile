import { Tabs } from 'expo-router'
import { ClipboardList, LayoutDashboard, MapPinned, Package, PackageSearch, Truck, UserRound, Wallet, Warehouse, type LucideIcon } from 'lucide-react-native'
import { View, type ColorValue } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useAuth } from '@/features/auth/AuthProvider'
import { hasTab, type WorkTab } from '@/features/auth/landing'
import { useDriverCapabilities } from '@/features/driver/useDriverQueries'
import { useLookupCapabilities } from '@/features/lookup/useLookupQueries'
import { useT } from '@/lib/i18n'
import { useFontFamily } from '@/theme/fonts'
import { useTheme } from '@/theme/theme'
import { space, TOUCH, type as scale } from '@/theme/tokens'

type TabLabel = `nav.${'overview' | 'tripList' | 'monitoring' | 'trips' | 'openTrips' | 'payroll' | 'warehouse' | 'lookup' | 'packages'}`

/** Nhãn và hình của từng tab làm việc; icon như mục điều hướng của bản web. */
const TAB_LOOK: Readonly<Record<WorkTab, { readonly label: TabLabel; readonly icon: LucideIcon }>> = {
  overview: { label: 'nav.overview', icon: LayoutDashboard },
  'trip-list': { label: 'nav.tripList', icon: Truck },
  monitoring: { label: 'nav.monitoring', icon: MapPinned },
  'company-payroll': { label: 'nav.payroll', icon: Wallet },
  trips: { label: 'nav.trips', icon: Truck },
  'open-trips': { label: 'nav.openTrips', icon: ClipboardList },
  payroll: { label: 'nav.payroll', icon: Wallet },
  warehouse: { label: 'nav.warehouse', icon: Warehouse },
  lookup: { label: 'nav.lookup', icon: PackageSearch },
  packages: { label: 'nav.packages', icon: Package },
  'warehouse-payroll': { label: 'nav.payroll', icon: Wallet },
  'dispatcher-payroll': { label: 'nav.payroll', icon: Wallet },
}

/**
 * Thanh tab đáy của người đã đăng nhập. Mỗi tab làm việc nằm sau `hasTab` (`features/auth/landing.ts`: phạm vi app của vai trò và quyền
 * của màn) qua `Tabs.Protected`: vai trò không có tab thì không thấy và không mở được route. Quản lý công ty: Tổng quan · Chuyến hàng ·
 * Giám sát · Lương · Tài khoản; điều phối viên: Chuyến hàng · Giám sát · Lương · Tài khoản; tài xế: Chuyến của tôi · Tài khoản; nhân viên kho: Kho · Tra
 * cứu · Kho kiện · Lương · Tài khoản. Tab có nguồn dữ liệu chưa làm được việc của nó thì ẩn (Tra cứu theo
 * `useLookupCapabilities().available`). Màn mới thêm tên vào `WORK_TABS` / `ROLE_TABS` và một `Tabs.Screen` ở đây, trong issue của màn đó.
 */
export default function AppLayout() {
  const { colors } = useTheme()
  const t = useT()
  const { user } = useAuth()
  const insets = useSafeAreaInsets()
  const labelFont = useFontFamily('text', scale.meta.fontWeight)
  const lookup = useLookupCapabilities()
  const driver = useDriverCapabilities()
  // Tab mà nguồn dữ liệu đang dùng làm được; tab khác luôn có nguồn
  const sourced = (name: WorkTab) => {
    if (name === 'lookup') return lookup.available
    if (name === 'open-trips') return driver.tripClaims
    return true
  }
  const tab = (name: WorkTab) => {
    const { label, icon: Icon } = TAB_LOOK[name]
    return (
      <Tabs.Protected key={name} guard={hasTab(user?.role, name) && sourced(name)}>
        <Tabs.Screen name={name} options={{ title: t(label), tabBarIcon: ({ color, focused }) => <TabIcon icon={Icon} color={color} focused={focused} /> }} />
      </Tabs.Protected>
    )
  }
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.text3,
        // Thanh tab của thư viện chừa 5 mỗi bên trong từng tab; năm tab (quản lý công ty, nhân viên kho) ở màn 360 cần cả phần đó để nhãn không bị cắt
        tabBarLabelStyle: {
          fontSize: scale.meta.fontSize,
          // Nhãn tab không qua AppText: tự chọn file Be Vietnam Pro 500 khi font đã nạp, chưa nạp thì font hệ thống cùng độ đậm
          ...(labelFont === undefined ? { fontWeight: scale.meta.fontWeight } : { fontFamily: labelFont, fontWeight: 'normal' }),
          marginHorizontal: -5,
          maxWidth: '120%',
        },
        // Mỗi tab cao 56 (vùng chạm tối thiểu) cộng vùng an toàn dưới đáy máy; chiều cao mặc định cắt mất nhãn 14
        // Ô icon rộng hơn icon để viên chỉ báo của tab đang mở có chỗ (`TabIcon`)
        tabBarIconStyle: { width: TAB_PILL.width, height: TAB_PILL.height },
        tabBarStyle: { height: TOUCH + space[2] + insets.bottom, paddingTop: space[1], paddingBottom: insets.bottom + space[1], backgroundColor: colors.bg, borderTopColor: colors.border },
      }}>
      <Tabs.Screen name="index" options={{ href: null }} />
      {tab('overview')}
      {tab('trip-list')}
      {tab('monitoring')}
      {tab('company-payroll')}
      {tab('trips')}
      {tab('open-trips')}
      {tab('payroll')}
      {tab('warehouse')}
      {tab('lookup')}
      {tab('packages')}
      {tab('warehouse-payroll')}
      {tab('dispatcher-payroll')}
      <Tabs.Screen name="account" options={{ title: t('nav.account'), tabBarIcon: ({ color, focused }) => <TabIcon icon={UserRound} color={color} focused={focused} /> }} />
    </Tabs>
  )
}

/** Viên chỉ báo sau icon của tab đang mở (như thanh tab của mockup app V2.3): nền cyan nhạt, cùng cỡ cho mọi tab. */
const TAB_PILL = { width: 52, height: 28 } as const

/** Icon của một tab: tab đang mở có viên nền `primaryBg` sau icon, ngoài màu chữ — trạng thái không chỉ nằm ở màu. */
function TabIcon({ icon: Icon, color, focused }: { readonly icon: LucideIcon; readonly color: ColorValue; readonly focused: boolean }) {
  const { colors } = useTheme()
  return (
    <View style={{ ...TAB_PILL, borderRadius: TAB_PILL.height / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? colors.primaryBg : 'transparent' }}>
      <Icon color={color} size={24} strokeWidth={1.5} />
    </View>
  )
}
