import type { Dictionary } from '../types'
import type { warehouseCustomers as source } from '../vi/warehouseCustomers'

export const warehouseCustomers = {
  title: 'Shipping customers',
  description: 'Track package receiving progress by delivery requirement.',
  loading: 'Loading shipping customers',
  empty: 'No customers with delivery requirements yet.',
  emptyDescription: 'Customers of new delivery requirements will appear here.',
  unknownCustomer: 'Unnamed customer',
  requirementCount: { one: '{count} delivery requirement', other: '{count} delivery requirements' },
  requirement: 'Delivery requirement #{id}',
  destination: 'Destination: {address}',
  packageCount: '{received} / {expected} packages',
  receivedCount: { one: '{count} package received', other: '{count} packages received' },
  remaining: { one: '{count} package still expected', other: '{count} packages still expected' },
  complete: 'Expected package count reached',
  exceeded: { one: '{count} package above expected count', other: '{count} packages above expected count' },
  noExpected: 'No expected package count',
  progress: '{name}: receiving progress',
  status: {
    PENDING: 'Pending',
    ASSIGNED: 'Assigned to trip',
    IN_TRIP: 'In transit',
    DELIVERED: 'Delivered',
    PARTIAL: 'Short delivered',
  },
} as const satisfies Dictionary<typeof source>
