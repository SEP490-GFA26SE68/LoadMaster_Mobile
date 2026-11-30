import type { Dictionary } from '../types'
import type { nav as source } from '../vi/nav'

export const nav = {
  trips: 'My trips',
  openTrips: 'Open trips',
  payroll: 'Payroll',
  warehouse: 'Warehouse',
  lookup: 'Lookup',
  packages: 'Packages',
  overview: 'Overview',
  tripList: 'Trips',
  monitoring: 'Monitoring',
  account: 'Account',
} satisfies Dictionary<typeof source>
