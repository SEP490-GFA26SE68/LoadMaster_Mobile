import { account } from './en/account'
import { accountLock } from './en/accountLock'
import { apiErrors } from './en/apiErrors'
import { appLock } from './en/appLock'
import { assistant } from './en/assistant'
import { auth } from './en/auth'
import { backendErrors } from './en/backendErrors'
import { common } from './en/common'
import { companyFleet } from './en/companyFleet'
import { companyPackages } from './en/companyPackages'
import { companyRequirements } from './en/companyRequirements'
import { companyTrips } from './en/companyTrips'
import { companyWarehouses } from './en/companyWarehouses'
import { dataErrors } from './en/dataErrors'
import { driver } from './en/driver'
import { errors } from './en/errors'
import { issues } from './en/issues'
import { language } from './en/language'
import { liveTrip } from './en/liveTrip'
import { lookup } from './en/lookup'
import { lumo } from './en/lumo'
import { manager } from './en/manager'
import { monitoring } from './en/monitoring'
import { nav } from './en/nav'
import { notifications } from './en/notifications'
import { officeServer } from './en/officeServer'
import { openTrips } from './en/openTrips'
import { overview } from './en/overview'
import { packageLookup } from './en/packageLookup'
import { payroll } from './en/payroll'
import { driverOffline } from './en/driverOffline'
import { proof } from './en/proof'
import { roles } from './en/roles'
import { serverWarehouse } from './en/serverWarehouse'
import { settings } from './en/settings'
import { status } from './en/status'
import { stopOrder } from './en/stopOrder'
import { support } from './en/support'
import { tripException } from './en/tripException'
import { tripClaims } from './en/tripClaims'
import { tripPlan } from './en/tripPlan'
import { tripReport } from './en/tripReport'
import { trips } from './en/trips'
import { verify } from './en/verify'
import { warehouse } from './en/warehouse'
import { warehouse3d } from './en/warehouse3d'
import { warehouseCustomers } from './en/warehouseCustomers'
import { warehouseFinished } from './en/warehouseFinished'
import { warehouseLoading } from './en/warehouseLoading'
import { warehouseSession } from './en/warehouseSession'
import { vehiclePresence } from './en/vehiclePresence'
import { warehouseServer } from './en/warehouseServer'
import { warehouseStaging } from './en/warehouseStaging'
import { warehouseTrips } from './en/warehouseTrips'
import type { Dictionary } from './types'
import type { vi } from './vi'

export const en = {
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
} satisfies Dictionary<typeof vi>
