import type { Dictionary } from '../types'
import type { companyWarehouses as source } from '../vi/companyWarehouses'

export const companyWarehouses = {
  title: 'Warehouses',
  loading: 'Loading warehouses',
  default: 'Default warehouse',
  active: 'Active',
  inactive: 'Inactive',
  noLocation: 'This warehouse has no coordinates, so directions are not available.',
  directions: 'Directions',
  directionsTo: 'Directions to {name}',
  directionsHint: 'Opens Google Maps',
  emptyTitle: 'No warehouses have been registered yet',
  emptyDescription: 'Warehouses added on the web will appear here.',
  staff: {
    title: 'Assigned staff',
    loading: 'Loading assignments…',
    retry: 'Try again: staff of {name}',
    empty: 'No staff are assigned to this warehouse.',
    inactive: 'Inactive account',
  },
} as const satisfies Dictionary<typeof source>
