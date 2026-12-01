import type { Dictionary } from '../types'
import type { common as source } from '../vi/common'

export const common = {
  loading: 'Loading…',
  retry: 'Try again',
  loadFailed: 'Could not load data',
  back: 'Back',
  close: 'Close',
  dismiss: 'Dismiss',
  offline: {
    banner: 'No connection. This screen shows the data already loaded; saving is paused until you are back online.',
    writeBlocked: 'No connection — wait until you are back online to save.',
  },
  stop: 'Stop {number}',
  pdf: { print: 'Print', share: 'Share PDF' },
  list: {
    all: 'All',
    loadingMore: 'Loading more',
    noMatchTitle: 'Nothing matches the filters',
    noMatchDescription: 'Try another keyword, or remove some filters.',
    clearFilters: 'Clear filters',
  },
  picker: {
    hint: 'Opens the list to choose from',
    search: 'Search the list',
    more: 'Showing {shown} of {total}. Type to find more.',
    noMatch: 'Nothing matches.',
  },
  listAnd: 'and',
  deliveryIssueKinds: { damaged: 'Damaged', missing: 'Missing', refused: 'Refused by customer', other: 'Other' },
  tripExceptionTypes: { TRAFFIC: 'Traffic jam', ACCIDENT: 'Accident', ROAD_CONSTRUCTION: 'Road works', VEHICLE_BREAKDOWN: 'Vehicle breakdown', OTHER: 'Other' },
  deadlineStatuses: { OK: 'On time', AT_RISK: 'Tight', MISSED: 'Expected late' },
  arrivalStatuses: { onTime: 'Arrived on time', late: 'Arrived late' },
  verifyMethods: { QR: 'QR scan', CODE: 'Typed code', MANUAL: 'By hand' },
  manualConfirmReasons: { LABEL_DAMAGED: 'Label torn / missing', QR_UNREADABLE: 'QR unreadable', OTHER: 'Other' },
  handlingClasses: { STANDARD: 'Standard', FRAGILE: 'Fragile', REFRIGERATED: 'Refrigerated', HAZARDOUS: 'Hazardous', HIGH_VALUE: 'High value' },
  packageStatuses: {
    IMPORTED: 'Imported',
    ASSIGNED: 'Assigned to trip',
    STAGED: 'Staged',
    LOADED: 'Loaded',
    IN_TRANSIT: 'In transit',
    DELIVERED: 'Delivered',
    RETURNED: 'Returned',
  },
  packageFlags: { NOT_FOUND: 'Not found', DAMAGED: 'Damaged' },
  obstacleTypes: { WHEEL_ARCH: 'Wheel arch', COOLING_UNIT: 'Cooling unit', PARTITION: 'Partition', RESERVED_ZONE: 'Reserved zone', OTHER: 'Other obstacle' },
} satisfies Dictionary<typeof source>
