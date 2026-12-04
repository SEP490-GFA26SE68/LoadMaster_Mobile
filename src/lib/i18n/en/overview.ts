import type { Dictionary } from '../types'
import type { overview as source } from '../vi/overview'

export const overview = {
  title: 'Overview',
  emptyDescription: 'Pick another period to see the figures of the trips that run in it.',
  shortcuts: {
    requirements: 'Delivery requirements',
    fleet: 'Fleet',
    warehouses: 'Warehouses',
    packages: 'Package pool',
    tripClaims: 'Trip claims',
  },
  fleetStatus: {
    available: 'Available',
    in_use: 'On a trip',
    maintenance: 'Maintenance',
  },
  statusRow: '{count} · {share}',
  statusRowA11y: '{status}: {count}, {share}',
  vehicleRow: '{weight} · {share}',
  vehicleRowA11y: '{vehicle}: {weight}, {share}',
  fillChart: {
    previous: 'Previous day with figures',
    next: 'Next day with figures',
    reading: '{percent} · {trips}',
    rowA11y: '{day}: {percent}, {trips}',
    table: 'Show the table',
  },
  report: { ready: 'The report is ready', readyDescription: 'File {file}.' },
  customPeriod: {
    title: 'Custom period',
    description: 'Figures follow the running date of each trip, both days included. A period lasts {max} days at most.',
    submit: 'Show this period',
    errors: {
      invalid: 'Enter a real date as dd/mm/yyyy.',
      reversed: 'The end date cannot be before the start date.',
      tooLong: 'A period lasts {max} days at most.',
    },
  },
} satisfies Dictionary<typeof source>
