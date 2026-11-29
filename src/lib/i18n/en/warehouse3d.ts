/** Khung 3D kho (`Warehouse3D`, WebView chạy bản nhúng của web): công tắc 3D / 2D ở bước xếp, câu khi tự về 2D, màn xem phương án 3D. */
import type { Dictionary } from '../types'
import type { warehouse3d as source } from '../vi/warehouse3d'

export const warehouse3d = {
  view3d: '3D view',
  view2d: '2D plan',
  viewMode: 'How to view the package position',
  opening: 'Opening the 3D view…',
  frameLabel: '3D view of package positions in the truck',
  fallback: {
    webgl: 'This device cannot draw the 3D view, so the 2D plan is shown.',
    contextLost: 'The 3D view stopped because the device ran out of graphics memory, so the 2D plan is shown.',
    scene: 'The loading session lacks the measurements for the 3D view, so the 2D plan is shown.',
    error: 'The 3D view hit an error, so the 2D plan is shown.',
    timeout: 'The 3D view took too long to open, so the 2D plan is shown.',
    load: 'The 3D view could not be opened, so the 2D plan is shown.',
  },
  plan: {
    title: '3D plan',
    open: 'View in 3D',
    stale: 'The plan is outdated — waiting for the dispatcher to optimize and approve again.',
    pollingStopped: 'Stopped refreshing after 20 minutes. Tap Refresh to read the plan again.',
    listTitle: 'Packages in the plan',
    unavailable: 'The 3D view is not available on this device. The package list is still below.',
  },
  info: {
    code: 'Package code',
    stop: 'Delivery stop',
    size: 'Size',
    weight: 'Weight',
    sequence: 'Loading order',
    outcome: 'Status',
  },
} satisfies Dictionary<typeof source>
