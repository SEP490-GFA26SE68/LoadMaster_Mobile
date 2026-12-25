import { account } from './vi/account'
import { accountLock } from './vi/accountLock'
import { apiErrors } from './vi/apiErrors'
import { appLock } from './vi/appLock'
import { assistant } from './vi/assistant'
import { auth } from './vi/auth'
import { backendErrors } from './vi/backendErrors'
import { common } from './vi/common'
import { companyFleet } from './vi/companyFleet'
import { companyPackages } from './vi/companyPackages'
import { companyRequirements } from './vi/companyRequirements'
import { companyTrips } from './vi/companyTrips'
import { companyWarehouses } from './vi/companyWarehouses'
import { dataErrors } from './vi/dataErrors'
import { driver } from './vi/driver'
import { errors } from './vi/errors'
import { issues } from './vi/issues'
import { language } from './vi/language'
import { liveTrip } from './vi/liveTrip'
import { lookup } from './vi/lookup'
import { lumo } from './vi/lumo'
import { manager } from './vi/manager'
import { monitoring } from './vi/monitoring'
import { nav } from './vi/nav'
import { notifications } from './vi/notifications'
import { officeServer } from './vi/officeServer'
import { openTrips } from './vi/openTrips'
import { overview } from './vi/overview'
import { packageLookup } from './vi/packageLookup'
import { payroll } from './vi/payroll'
import { driverOffline } from './vi/driverOffline'
import { proof } from './vi/proof'
import { roles } from './vi/roles'
import { serverWarehouse } from './vi/serverWarehouse'
import { settings } from './vi/settings'
import { status } from './vi/status'
import { stopOrder } from './vi/stopOrder'
import { support } from './vi/support'
import { tripException } from './vi/tripException'
import { tripClaims } from './vi/tripClaims'
import { tripPlan } from './vi/tripPlan'
import { tripReport } from './vi/tripReport'
import { trips } from './vi/trips'
import { verify } from './vi/verify'
import { warehouse } from './vi/warehouse'
import { warehouse3d } from './vi/warehouse3d'
import { warehouseCustomers } from './vi/warehouseCustomers'
import { warehouseFinished } from './vi/warehouseFinished'
import { warehouseLoading } from './vi/warehouseLoading'
import { warehouseSession } from './vi/warehouseSession'
import { vehiclePresence } from './vi/vehiclePresence'
import { warehouseServer } from './vi/warehouseServer'
import { warehouseStaging } from './vi/warehouseStaging'
import { warehouseTrips } from './vi/warehouseTrips'

/**
 * Từ điển nguồn của app. `en.ts` khai `satisfies Dictionary<typeof vi>`: thiếu hoặc thừa key là lỗi lúc kiểm kiểu.
 *
 * - Mỗi nhánh cấp 1 là một file trong `vi/`. Nhánh `assistant`, `dataErrors`, `issues`, `language`, `lookup`, `manager`, `monitoring`,
 *   `roles`, `serverWarehouse`, `status`, `trips`, `warehouse` chép từ bản web (`src/web-mirror.json`) — không sửa ở đây; nhánh còn lại là của mobile. Màn
 *   ưu tiên câu của nhánh chép (cùng chữ với web): kho `warehouse` (phiên xếp của máy chủ `serverWarehouse`), tra cứu kiện `lookup`, chuyến của điều phối viên và quản lý `trips`,
 *   giám sát và sự cố `monitoring`, số liệu của quản lý `manager`. Câu chỉ mobile cần nằm ở nhánh riêng
 *   của từng màn (`warehouseTrips`, `warehouseSession`, `warehouseStaging`, `warehouseLoading`, `warehouseFinished`, `warehouseCustomers`, `packageLookup`,
 *   `companyTrips`, `companyRequirements`, `companyFleet`, `companyWarehouses`, `companyPackages`, `overview`, `liveTrip`, trợ lý AI `lumo` cạnh nhánh chép `assistant`, trang Cài đặt `settings`, khoá ứng dụng `appLock`, yêu cầu hỗ trợ `support`, bằng chứng giao hàng `proof`, hàng chờ lúc mất mạng `driverOffline`), và phần máy chủ trả khác kho mẫu ở nhánh `officeServer` (màn văn phòng), `warehouseServer` (màn kho).
 * - Tham số viết `{ten}`; câu đổi theo số lượng là object đúng hai key `one` / `other` với tham số `{count}`.
 * - Tên riêng không dịch (LoadMaster, MOCK RESULT) để thẳng trong JSX.
 */
export const vi = {
  account,
  accountLock,
  apiErrors,
  appLock,
  assistant,
  auth,
  backendErrors,
  common,
  companyFleet,
  companyPackages,
  companyRequirements,
  companyTrips,
  companyWarehouses,
  dataErrors,
  driver,
  errors,
  issues,
  language,
  liveTrip,
  lookup,
  lumo,
  manager,
  monitoring,
  nav,
  notifications,
  officeServer,
  openTrips,
  overview,
  packageLookup,
  payroll,
  driverOffline,
  proof,
  roles,
  serverWarehouse,
  settings,
  status,
  stopOrder,
  support,
  tripException,
  tripClaims,
  tripPlan,
  tripReport,
  trips,
  verify,
  warehouse,
  warehouse3d,
  warehouseCustomers,
  warehouseFinished,
  warehouseLoading,
  warehouseSession,
  vehiclePresence,
  warehouseServer,
  warehouseStaging,
  warehouseTrips,
} as const
