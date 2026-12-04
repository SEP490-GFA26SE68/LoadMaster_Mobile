import type { Dictionary } from '../types'
import type { tripPlan as source } from '../vi/tripPlan'

export const tripPlan = {
  open: '3D plan',
  loading: 'Loading the plan',
  empty: {
    title: 'This trip has no approved plan yet',
    description: 'The plan appears here once the dispatcher approves it.',
  },
  noVehicle: 'The vehicle of this plan could not be read, so the 3D view is not available. The package list is below.',
  changed: 'The plan has changed, so the selected package was cleared.',
} as const satisfies Dictionary<typeof source>
