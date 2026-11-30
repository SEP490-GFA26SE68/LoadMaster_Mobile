import type { Dictionary } from '../types'
import type { companyPackages as source } from '../vi/companyPackages'

export const companyPackages = {
  list: {
    openHint: 'Opens the package',
  },
} as const satisfies Dictionary<typeof source>
