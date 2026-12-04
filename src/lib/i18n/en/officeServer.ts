import type { Dictionary } from '../types'
import type { officeServer as source } from '../vi/officeServer'

export const officeServer = {
  trips: {
    note: 'Trip details come from the server and cover the trip and its stops. Individual packages, warehouse progress and trip history are not available here yet.',
    noDeparture: 'No departure time yet',
    noVehicle: 'No vehicle assigned',
    departure: 'Departs {time} {date}',
    cancelled: 'Trip cancelled. Reason: {reason}',
    plannedArrival: 'Planned arrival {time} {date}',
    actualArrival: 'Arrived {time} {date}',
    stop: 'Stop {number} / {total}: {name}',
  },
  overview: {
    retired: 'Retired',
  },
} satisfies Dictionary<typeof source>
