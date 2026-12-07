/** Bước Xếp hàng của phiên kho (`LoadingStepView`): câu chỉ mobile cần, ngoài nhánh `warehouse` chép từ web — chú giải của sơ đồ thùng. */
import type { Dictionary } from '../types'
import type { warehouseLoading as source } from '../vi/warehouseLoading'

export const warehouseLoading = {
  sketch: { current: 'Package being loaded', loaded: 'Already loaded', obstacle: 'Obstacle' },
  scanStop: 'Load the stop',
  scanStopTitle: 'Load every package of stop {stop}',
  scanStopDescription: 'Scan or type one label of stop {stop} to load every remaining package of that stop onto the vehicle. This step needs package {id} · {name}.',
} satisfies Dictionary<typeof source>
