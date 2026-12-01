import type { Dictionary } from '../types'
import type { tripClaims as source } from '../vi/tripClaims'

export const tripClaims = {
  title: 'Trip claims',
  loading: 'Loading trip claims',
  readOnly: 'Claims are approved or rejected by the dispatcher on the web app.',
  emptyTitle: 'There are no pending trip claims',
  emptyDescription: 'A claim appears here when a driver asks for an open trip.',
  unnamedTrip: 'Unnamed trip',
  departureAt: 'Departure: {time} · {date}',
  departureUnknown: 'Departure time unavailable',
  origin: 'Origin warehouse: {name}',
  originUnknown: 'Not provided',
  stopCount: { one: '{count} delivery stop', other: '{count} delivery stops' },
  driver: 'Requesting driver',
  noPhone: 'No phone number provided',
  note: 'Message: {note}',
  sentAt: 'Sent at {time} · {date}',
  openHint: 'Open trip details',
  entry: 'Trip claims',
  entryPending: { one: 'Trip claims ({count})', other: 'Trip claims ({count})' },
} satisfies Dictionary<typeof source>
